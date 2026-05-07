import { authenticatedFetch } from "@/lib/api";
import { CreateMeetingRequest } from "@/types/meeting";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const meetingService = {
  createMeeting: async (data: CreateMeetingRequest) => {
    try {
      const res = await authenticatedFetch(`${API_URL}/meetings`, {
        method: 'POST',
        body: JSON.stringify(data)
      });
      
      if (!res) return { success: false, message: 'Unauthorized or connection failed' };
      
      return await res.json();
    } catch (err) {
      console.error('Error creating meeting:', err);
      return { success: false, message: 'API Connection Error' };
    }
  },

  getMeetings: async () => {
    try {
      const res = await authenticatedFetch(`${API_URL}/meetings`);
      if (!res) return { success: false, message: 'Unauthorized' };
      return await res.json();
    } catch (err) {
      return { success: false, message: 'API Connection Error' };
    }
  },
  
  getMeetingById: async (id: string) => {
    try {
      const res = await authenticatedFetch(`${API_URL}/meetings/${id}`);
      if (!res) return { success: false, message: 'Unauthorized' };
      return await res.json();
    } catch (err) {
      return { success: false, message: 'API Connection Error' };
    }
  }
};
