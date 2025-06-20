// import React from "react";
// import { PieChart, Pie, Cell } from "recharts";

// function NutrientChart({ label, used, goal, usedColor = "#0088FE", remainingColor = "#f0f0f0" }) {
//   const data = [
//     { name: "Used", value: used },
//     { name: "Remaining", value: Math.max(goal - used, 0) },
//   ];

//   return (
//     <div style={{ textAlign: "center", margin: "20px" }}>
//       <h3>{label}</h3>
//       <PieChart width={200} height={200}>
//         <Pie
//           data={data}
//           dataKey="value"
//           cx="50%"
//           cy="50%"
//           innerRadius={60}
//           outerRadius={80}
//           startAngle={90}
//           endAngle={-270}
//         >
//           <Cell key="used" fill={usedColor} />
//           <Cell key="remaining" fill={remainingColor} />
//         </Pie>
//       </PieChart>
//       <div style={{ fontSize: "24px", fontWeight: "bold" }}>
//         {Math.round(used)} / {Math.round(goal)}
//       </div>
//       <div>Total</div>
//     </div>
//   );
// }

// export default NutrientChart;


import React from "react";
import { PieChart, Pie, Cell } from "recharts";

function NutrientChart({ label, used, goal, usedColor = "#0088FE", remainingColor = "#f0f0f0" }) {
  const data = [
    { name: "Used", value: used },
    { name: "Remaining", value: Math.max(goal - used, 0) },
  ];

  // If used >= goal, color is red, else original usedColor
  const usedSliceColor = used >= goal ? "#6b210d" : usedColor;

  return (
    <div style={{ textAlign: "center", margin: "20px" }}>
      <h3>{label}</h3>
      <PieChart width={200} height={200}>
        <Pie
          data={data}
          dataKey="value"
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={80}
          startAngle={90}
          endAngle={-270}
        >
          <Cell key="used" fill={usedSliceColor} />
          <Cell key="remaining" fill={remainingColor} />
        </Pie>
      </PieChart>
      <div style={{ fontSize: "24px", fontWeight: "bold" }}>
        {Math.round(used)} / {Math.round(goal)}
      </div>
      <div>Total</div>
    </div>
  );
}

export default NutrientChart;
