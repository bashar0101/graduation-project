import React from "react";
import { PieChart, Pie, Cell } from "recharts";

function NutrientChart({ label, value, goal, color }) {
  const data = [
    { name: "Remaining", value: goal - value },
    { name: "Consumed", value: value },
  ];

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
          <Cell key="consumed" fill={color} />
          <Cell key="remaining" fill="#f0f0f0" />
        </Pie>
      </PieChart>
      <div style={{ fontSize: "24px", fontWeight: "bold" }}>
         {Math.round(goal)} / {Math.round(value)} 
      </div>
      <div>Total</div>
    </div>
  );
}

export default NutrientChart;
