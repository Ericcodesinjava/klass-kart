import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { classesData } from "../data/classesData";
import { API } from "@/lib/api";

// Extract unique categories from classesData
const allCategories = Array.from(new Set(classesData.map(cls => cls.category)));

const SelectInterests: React.FC = () => {
  const [selected, setSelected] = useState<string[]>([]);
  const navigate = useNavigate();

  const handleToggle = (category: string) => {
    setSelected(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userId = localStorage.getItem("userId");
    if (!userId) {
      alert("User not found. Please log in again.");
      navigate("/login");
      return;
    }
    try {
      const token = localStorage.getItem("token");
      const headers: any = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}/api/auth/interests/${userId}`, {
        method: "POST",
        headers,
        body: JSON.stringify({ interests: selected })
      });
      if (res.ok) {
        localStorage.setItem("userInterests", JSON.stringify(selected));
        localStorage.setItem("interestsSet", "true");
        navigate("/dashboard");
      } else {
        alert("Failed to save interests. Please try again.");
      }
    } catch (err) {
      alert("Failed to save interests. Please try again.");
    }
  };

  return (
    <div className="max-w-xl mx-auto mt-12 p-6 bg-white rounded shadow">
      <h2 className="text-2xl font-bold mb-4 text-center">Tell us your interests</h2>
      <form onSubmit={handleSubmit}>
        <div className="flex flex-wrap gap-3 justify-center mb-6">
          {allCategories.map(category => (
            <button
              type="button"
              key={category}
              className={`px-4 py-2 rounded-full border transition-colors ${selected.includes(category) ? "bg-blue-600 text-white border-blue-600" : "bg-gray-100 text-gray-700 border-gray-300"}`}
              onClick={() => handleToggle(category)}
            >
              {category}
            </button>
          ))}
        </div>
        <button
          type="submit"
          className="w-full py-2 px-4 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:opacity-50"
          disabled={selected.length === 0}
        >
          Save Interests
        </button>
      </form>
    </div>
  );
};

export default SelectInterests;
