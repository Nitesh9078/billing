import React from 'react';

interface Stat {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}

interface StatsGridProps {
  stats: Stat[];
}

const colorClasses = {
  green: {
    bg: 'bg-green-50',
    iconBg: 'bg-green-100',
    text: 'text-green-800'
  },
  blue: {
    bg: 'bg-blue-50',
    iconBg: 'bg-blue-100',
    text: 'text-blue-800'
  },
  purple: {
    bg: 'bg-purple-50',
    iconBg: 'bg-purple-100',
    text: 'text-purple-800'
  },
  red: {
    bg: 'bg-red-50',
    iconBg: 'bg-red-100',
    text: 'text-red-800'
  }
};

const StatCard: React.FC<{ stat: Stat }> = ({ stat }) => {
  const colors = colorClasses[stat.color as keyof typeof colorClasses] || colorClasses.blue;
  
  return (
    <div className={`p-6 rounded-2xl flex items-center space-x-4 shadow-sm border border-gray-100 ${colors.bg}`}>
      <div className={`p-4 rounded-full ${colors.iconBg}`}>
        {stat.icon}
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">{stat.title}</p>
        <p className="text-3xl font-bold text-dark-text mt-1">{stat.value}</p>
      </div>
    </div>
  );
}

const StatsGrid: React.FC<StatsGridProps> = ({ stats }) => {
  return (
    <div>
      <h2 className="text-2xl font-bold text-dark-text mb-4 font-poppins">Overview</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <StatCard key={index} stat={stat} />
        ))}
      </div>
    </div>
  );
};

export default StatsGrid;
