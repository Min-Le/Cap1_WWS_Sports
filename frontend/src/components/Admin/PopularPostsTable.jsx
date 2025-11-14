import React from 'react';

const PopularPostsTable = () => {
  const rows = [
    { id: 1, image: '/placeholder.png', name: 'Super Bite Packaging', date: 'March 29, 2022', views: '362.824', likes: '22.560', comments: '1.480' },
    { id: 2, image: '/placeholder.png', name: 'Awesome Layout', date: 'Feb 10, 2022', views: '120.450', likes: '8.540', comments: '230' },
  ];

  return (
    <div className="bg-white rounded shadow-sm p-4">
      <div className="text-lg font-semibold mb-3">Most Popular Post</div>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-gray-500">
            <th className="py-2">Images</th>
            <th className="py-2">Name</th>
            <th className="py-2">Date</th>
            <th className="py-2">Views</th>
            <th className="py-2">Likes</th>
            <th className="py-2">Comments</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id} className="border-t">
              <td className="py-2"><img src={r.image} alt={r.name} className="w-16 h-10 object-cover rounded"/></td>
              <td className="py-2">{r.name}</td>
              <td className="py-2 text-gray-500">{r.date}</td>
              <td className="py-2">{r.views}</td>
              <td className="py-2">{r.likes}</td>
              <td className="py-2">{r.comments}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PopularPostsTable;
