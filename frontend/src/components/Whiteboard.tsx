import React, { useRef, useEffect, useState } from 'react';
import { RotateCcw, X, Edit3, Trash2, Eraser } from 'lucide-react';
import { authenticatedFetch } from '@/lib/api';

interface WhiteboardProps {
  socket: any;
  meetingId: string;
  userId: number;
  userName: string;
  token: string;
  isGuest?: boolean;
  onClose: () => void;
}

const Whiteboard: React.FC<WhiteboardProps> = ({ socket, meetingId, userId, userName, token, isGuest, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#3B82F6');
  const [lineWidth, setLineWidth] = useState(3);
  const [isEraser, setIsEraser] = useState(false);
  const [prevColor, setPrevColor] = useState('#3B82F6');
  const [currentStroke, setCurrentStroke] = useState<any[]>([]);
  const [currentController, setCurrentController] = useState<{ user_id: number | null, name: string | null }>({ user_id: null, name: null });
  const [settings, setSettings] = useState({ enabled: true, internalOnly: false });

  const hasControl = currentController.user_id === userId;


  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Set canvas size to match container (with scaling for retina displays)
    const resizeCanvas = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (rect) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }
      
      const context = canvas.getContext('2d');
      if (context) {
        context.lineCap = 'round';
        context.lineJoin = 'round';
        contextRef.current = context;
        
        // Re-fetch annotations after resize to redraw
        fetchAnnotations();
      }
    };

    const fetchAnnotations = async () => {
      try {
        const res = await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/annotations/meeting/${meetingId}`);
        if (!res) return;
        const data = await res.json();
        if (data.success) {
           data.data.forEach((ann: any) => drawFromPayload(ann.payload));
        }
      } catch (err) {
        console.error('Failed to fetch annotations:', err);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Handle incoming annotations
    socket.on('annotation-received', (data: { user_id: number, payload: any }) => {
       drawFromPayload(data.payload);
    });

    socket.on('annotation-control-updated', (data: { user_id: number, name: string }) => {
      setCurrentController(data);
      if (data.user_id !== userId) {
        setIsDrawing(false);
      }
    });

    socket.on('annotation-settings-updated', (data: any) => {
      setSettings(data);
    });

    socket.on('annotation-error', (data: { message: string }) => {
      // You could use a toast here
      alert(data.message);
    });

    // Request initial control if nobody has it (optional, but makes it immediate for the first person)
    socket.emit('get-annotation-state', { meeting_id: meetingId });

    return () => {
      socket.off('annotation-received');
      socket.off('annotation-control-updated');
      socket.off('annotation-settings-updated');
      socket.off('annotation-error');
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [socket, meetingId, userId]);

  useEffect(() => {
    if (contextRef.current) {
      contextRef.current.strokeStyle = color;
      contextRef.current.lineWidth = lineWidth;
      contextRef.current.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
    }
  }, [color, lineWidth, isEraser]);

  const requestControl = () => {
    socket.emit('request-annotation-control', {
      meeting_id: meetingId,
      user_id: userId,
      name: userName,
      is_guest: isGuest
    });
  };

  const startDrawing = (e: any) => {
    if (!hasControl) {
      requestControl();
      return;
    }
    const { offsetX, offsetY } = getCoordinates(e);
    contextRef.current?.beginPath();
    contextRef.current?.moveTo(offsetX, offsetY);
    setIsDrawing(true);

    const payload = {
        type: 'draw',
        x: offsetX,
        y: offsetY,
        color: isEraser ? 'rgba(0,0,0,1)' : color,
        width: lineWidth,
        isStarting: true,
        isEraser: isEraser
    };

    socket.emit('send-annotation', {
      meeting_id: meetingId,
      user_id: userId,
      payload
    });

    setCurrentStroke([{ x: offsetX, y: offsetY }]);
  };

  const finishDrawing = async () => {
    contextRef.current?.closePath();
    setIsDrawing(false);

    if (currentStroke.length > 0) {
      const strokePayload = {
        type: 'stroke',
        color: isEraser ? 'rgba(0,0,0,1)' : color,
        width: lineWidth,
        points: currentStroke,
        isEraser: isEraser
      };

      try {
        await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/annotations`, {
          method: 'POST',
          body: JSON.stringify({
            meeting_id: meetingId,
            payload: strokePayload
          })
        });
      } catch (err) {
        console.error('Failed to persist annotation:', err);
      }
      
      setCurrentStroke([]);
    }
  };

  const draw = (e: any) => {
    if (!isDrawing || !hasControl) return;
    const { offsetX, offsetY } = getCoordinates(e);
    
    contextRef.current?.lineTo(offsetX, offsetY);
    contextRef.current?.stroke();

    const payload = {
        type: 'draw',
        x: offsetX,
        y: offsetY,
        color: isEraser ? 'rgba(0,0,0,1)' : color,
        width: lineWidth,
        isStarting: false,
        isEraser: isEraser
    };

    socket.emit('send-annotation', {
      meeting_id: meetingId,
      user_id: userId,
      payload
    });

    setCurrentStroke(prev => [...prev, { x: offsetX, y: offsetY }]);
  };

  const drawFromPayload = (payload: any) => {
    if (!contextRef.current) return;
    const ctx = contextRef.current;
    
    const prevStrokeStyle = ctx.strokeStyle;
    const prevLineWidth = ctx.lineWidth;
    const prevGCO = ctx.globalCompositeOperation;

    ctx.strokeStyle = payload.color;
    ctx.lineWidth = payload.width;
    
    if (payload.isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)'; // Must be fully opaque for destination-out
    } else {
      ctx.globalCompositeOperation = 'source-over';
    }

    if (payload.type === 'clear') {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      return;
    }

    if (payload.type === 'stroke' && payload.points) {
      // Handle batched stroke persistence
      if (payload.points.length > 0) {
        ctx.beginPath();
        ctx.moveTo(payload.points[0].x, payload.points[0].y);
        for (let i = 1; i < payload.points.length; i++) {
          ctx.lineTo(payload.points[i].x, payload.points[i].y);
        }
        ctx.stroke();
      }
    } else {
      // Handle real-time single point sync
      if (payload.isStarting) {
        ctx.beginPath();
        ctx.moveTo(payload.x, payload.y);
      } else {
        ctx.lineTo(payload.x, payload.y);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = prevStrokeStyle;
    ctx.lineWidth = prevLineWidth;
    ctx.globalCompositeOperation = prevGCO;
  };

  const getCoordinates = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return { offsetX: 0, offsetY: 0 };

    if (e.touches && e.touches.length > 0) {
      const rect = canvas.getBoundingClientRect();
      return {
        offsetX: e.touches[0].clientX - rect.left,
        offsetY: e.touches[0].clientY - rect.top
      };
    }
    
    // Support for both React SyntheticEvent and native MouseEvent
    return { 
      offsetX: e.nativeEvent?.offsetX ?? e.offsetX, 
      offsetY: e.nativeEvent?.offsetY ?? e.offsetY 
    };
  };

  const clearCanvas = async () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (context && canvas) {
      // Clear locally
      context.clearRect(0, 0, canvas.width, canvas.height);
      
      // Broadcast clear event to others
      const payload = { type: 'clear' };
      socket.emit('send-annotation', {
        meeting_id: meetingId,
        user_id: userId,
        payload
      });

      // Persist the clear event so late-joiners also get a cleared canvas
      try {
        await authenticatedFetch(`${process.env.NEXT_PUBLIC_API_URL}/annotations`, {
          method: 'POST',
          body: JSON.stringify({
            meeting_id: meetingId,
            payload
          })
        });
      } catch (err) {
        console.error('Failed to persist clear event:', err);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-12">
      <div className="bg-slate-900 border border-white/10 rounded-2xl sm:rounded-[2.5rem] w-full h-full relative flex flex-col overflow-hidden shadow-2xl">
        
        {/* Toolbar */}
        <div className="p-2.5 sm:p-4 md:p-6 border-b border-white/5 flex flex-col gap-2 sm:gap-4">
          {/* Top row: title + close/clear */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
               <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
                  <Edit3 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
               </div>
               <h3 className="text-sm sm:text-lg font-bold text-white">Whiteboard</h3>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3">
              <div className="hidden sm:flex flex-col items-end mr-2 sm:mr-4">
                 <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Annotator</span>
                 <span className="text-xs sm:text-sm text-blue-400 font-medium">{currentController.name || 'None'}</span>
              </div>
              <button 
                onClick={clearCanvas} 
                disabled={!hasControl}
                title="Clear"
                className={`p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all border border-white/5 ${!hasControl ? 'opacity-30 cursor-not-allowed' : ''}`}
              >
                <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button 
                onClick={onClose} 
                className="px-3 sm:px-6 py-2 sm:py-3 rounded-xl sm:rounded-2xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20"
              >
                Done
              </button>
            </div>
          </div>

          {/* Bottom row: drawing tools */}
          <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
            {/* Color palette */}
            <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-white/5 border border-white/5">
              {['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#FFFFFF'].map(c => (
                <button 
                  key={c}
                  onClick={() => {
                    setColor(c);
                    setIsEraser(false);
                  }}
                  className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 transition-all hover:scale-125 ${!isEraser && color === c ? 'border-white scale-110 shadow-lg shadow-white/20' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            
            {/* Brush size */}
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-widest whitespace-nowrap">{isEraser ? 'Eraser' : 'Brush'} ({lineWidth})</span>
              <input 
                type="range" 
                min="1" 
                max="50" 
                value={lineWidth} 
                onChange={(e) => setLineWidth(parseInt(e.target.value))}
                className="w-16 sm:w-24 accent-blue-500 bg-slate-800 rounded-lg h-1.5 appearance-none cursor-pointer"
              />
            </div>

            {/* Eraser */}
            <button 
              onClick={() => {
                if (!isEraser) {
                  setPrevColor(color);
                  setColor('#020617');
                  setIsEraser(true);
                } else {
                  setColor(prevColor);
                  setIsEraser(false);
                }
              }}
              disabled={!hasControl}
              className={`p-2 sm:p-3 rounded-xl sm:rounded-2xl transition-all border ${!hasControl ? 'opacity-50 cursor-not-allowed' : ''} ${isEraser ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-600/30' : 'bg-white/5 border-white/5 text-slate-400 hover:text-white'}`}
            >
              <Eraser className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {!hasControl && (
              <button 
                onClick={requestControl}
                className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-xs font-bold transition-all shadow-lg shadow-amber-500/20"
              >
                Take Control
              </button>
            )}
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 bg-slate-950 cursor-crosshair overflow-hidden relative">
           <canvas 
             ref={canvasRef}
             onMouseDown={startDrawing}
             onMouseUp={finishDrawing}
             onMouseOut={finishDrawing}
             onMouseMove={draw}
             onTouchStart={startDrawing}
             onTouchEnd={finishDrawing}
             onTouchMove={draw}
             className={`w-full h-full ${!hasControl ? 'pointer-events-none' : ''}`}
           />
           
           <div className="absolute bottom-3 left-3 sm:bottom-6 sm:right-6 sm:left-auto p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-black/40 backdrop-blur-xl border border-white/10 pointer-events-none">
              <p className="text-[9px] sm:text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-1.5 sm:gap-2">
                 <span className={`w-2 h-2 rounded-full animate-pulse ${hasControl ? 'bg-green-500' : 'bg-blue-500'}`} />
                 {hasControl ? 'You have control' : `${currentController.name || 'Nobody'} is annotating`}
              </p>
           </div>
        </div>

      </div>
    </div>
  );
};

export default Whiteboard;
