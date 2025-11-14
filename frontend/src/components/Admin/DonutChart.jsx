import React from 'react';

const DonutChart = () => {
  return (
    <div className="bg-white p-4 rounded shadow-sm h-64 flex flex-col items-center justify-center">
      <div className="text-sm text-gray-600 mb-2">Reached Audience</div>
      <div className="rounded-full bg-gradient-to-r from-blue-400 to-teal-300 w-32 h-32 flex items-center justify-center text-lg font-bold text-white">2.350</div>
      <div className="mt-3 text-sm text-gray-600 grid grid-cols-2 gap-4 w-full">
        <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-blue-500"></span> 55.80% Men</div>
        <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-teal-300"></span> 45.20% Women</div>
      </div>
    </div>
  );
};

export default DonutChart;
