export interface Meeting {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  creatorId: string;
  tenantId: string;
  participantIds: string[];
  coHostIds: string[];
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
}

export interface CreateMeetingRequest {
  title: string;
  start_time: string;
  end_time: string;
  participant_ids?: string[];
  co_host_ids?: string[];
}
