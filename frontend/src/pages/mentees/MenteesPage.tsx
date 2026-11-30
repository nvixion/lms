import React from 'react';
import { Card, Badge, Button } from '../../components/common';
import { Mail, ArrowUpRight, GraduationCap } from 'lucide-react';

export const MenteesPage: React.FC = () => {
  const mentees = [
    {
      id: 'usr_1',
      fullName: 'Ayooluwa Emmanuel',
      email: 'a.emmanuel@nvixion.edu',
      track: 'Frontend Engineering',
      progress: 68,
      activeMilestone: 'Milestone 3.4: Complete Intern Dashboard Prototype',
      lastActive: '25m ago',
      status: 'in_progress' as const,
    },
    {
      id: 'usr_2',
      fullName: 'Liam Chen',
      email: 'l.chen@nvixion.edu',
      track: 'Product Design',
      progress: 82,
      activeMilestone: 'Milestone 3.3: Interactive Component Library',
      lastActive: '1h ago',
      status: 'submitted' as const,
    },
    {
      id: 'usr_3',
      fullName: 'Sarah Al-Mansoor',
      email: 's.mansoor@nvixion.edu',
      track: 'Product Design',
      progress: 100,
      activeMilestone: 'Capstone Presentation Defense',
      lastActive: '3h ago',
      status: 'achieved' as const,
    },
    {
      id: 'usr_4',
      fullName: 'Dev Patel',
      email: 'd.patel@nvixion.edu',
      track: 'Backend Systems',
      progress: 45,
      activeMilestone: 'Milestone 2.2: OAuth 2.0 & Token Refresh Interceptors',
      lastActive: '5h ago',
      status: 'under_review' as const,
    },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-[#111827]">Cohort Mentees</h1>
            <Badge variant="in_progress">Spring 2025 Cycle</Badge>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Track individual intern learning velocity, review submissions, and provide targeted feedback.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Button variant="outline" size="sm" leftIcon={<Mail className="w-4 h-4" />}>
            Broadcast Announcement
          </Button>
        </div>
      </div>

      {/* Grid of Mentees */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {mentees.map((mentee) => (
          <Card key={mentee.id} className="p-4 sm:p-5 hover:border-purple-200 transition-all">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-brand-purple flex items-center justify-center font-bold text-sm">
                  {mentee.fullName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-[#111827] text-sm">{mentee.fullName}</h3>
                  <p className="text-xs text-gray-400 font-mono">{mentee.email}</p>
                </div>
              </div>
              <Badge variant={mentee.status} size="sm">
                {mentee.status.replace('_', ' ')}
              </Badge>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span className="flex items-center space-x-1.5">
                  <GraduationCap className="w-4 h-4 text-brand-purple" />
                  <span>{mentee.track}</span>
                </span>
                <span className="font-semibold text-brand-purple">{mentee.progress}% Velocity</span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-brand-purple h-full rounded-full transition-all duration-500"
                  style={{ width: `${mentee.progress}%` }}
                />
              </div>

              <div className="p-2.5 bg-[#F8FAFC] rounded-lg text-xs text-gray-600 border border-gray-100">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-0.5">
                  Current Deliverable
                </span>
                <p className="font-medium text-[#111827] truncate">{mentee.activeMilestone}</p>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-gray-400 text-[11px]">Active {mentee.lastActive}</span>
                <Button variant="ghost" size="sm" rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                  View Profile
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default MenteesPage;
