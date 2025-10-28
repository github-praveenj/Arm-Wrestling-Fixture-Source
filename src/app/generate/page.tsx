"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

interface Player {
  name: string;
  dob: string;
  teamOrDistrict: string;
  gender: "Men" | "Women";
  youth: "Right" | "Left" | "Both" | "";
  senior: "Right" | "Left" | "Both" | "";
  weight: number;
}

const generateWeightCategory = (gender: "Men" | "Women", weight: number) => {
  const menCats = [55, 60, 65, 70, 75, 80, 85, 90, 100, 110];
  const womenCats = [50, 55, 60, 65, 70, 75, 80, 85, 90];
  const categories = gender === "Men" ? menCats : womenCats;
  for (let i = 0; i < categories.length; i++) {
    if (weight <= categories[i]) return categories[i] + "kg";
  }
  return gender === "Men" ? "110+kg" : "90+kg";
};

const generateCSV = (players: Player[]) => {
  const grouped: Record<string, Player[]> = {};

  players.forEach((p) => {
    const base = `${p.gender}`;
    const category = generateWeightCategory(p.gender, p.weight);

    const append = (key: string) => {
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(p);
    };

    if (p.youth === "Right" || p.youth === "Both")
      append(`${base}_Youth_Right_${category}`);
    if (p.youth === "Left" || p.youth === "Both")
      append(`${base}_Youth_Left_${category}`);
    if (p.senior === "Right" || p.senior === "Both")
      append(`${base}_Senior_Right_${category}`);
    if (p.senior === "Left" || p.senior === "Both")
      append(`${base}_Senior_Left_${category}`);
  });

  Object.entries(grouped).forEach(([key, list]) => {
    const csv = [
      "Name,DOB,Team/District,Gender,Category,Weight (KG)",
      ...list.map(
        (p) =>
          `${p.name},${p.dob},${p.teamOrDistrict},${p.gender},${key
            .split("_")
            .slice(1, 4)
            .join("_")},${p.weight.toFixed(2)}`
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${key}.csv`;
    a.click();
  });
};

// DOB validation
const isValidDOB = (dob: string) => {
  const regex = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;
  if (!regex.test(dob)) return false;

  const [day, month, year] = dob.split("/").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getDate() === day &&
    date.getMonth() === month - 1 &&
    date.getFullYear() === year
  );
};

// Auto-format DOB
const autoFormatDOB = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
};

export default function GeneratePage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [form, setForm] = useState<Player>({
    name: "",
    dob: "",
    teamOrDistrict: "",
    gender: "Men",
    youth: "",
    senior: "",
    weight: 0,
  });
  const [dobError, setDobError] = useState("");
  const [weightError, setWeightError] = useState("");
  const [csvGenerated, setCsvGenerated] = useState(false);
  const [compLevel, setCompLevel] = useState("District");

  const router = useRouter();

  // ✅ Load players + ask restore confirmation
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedPlayers = localStorage.getItem("players");
      const level = localStorage.getItem("competitionLevel") || "District";
      setCompLevel(level);

      if (savedPlayers) {
        try {
          const parsed = JSON.parse(savedPlayers);
          if (parsed.length > 0) {
            const restore = window.confirm(
              `⚠️ A previous session with ${parsed.length} players was found. Do you want to restore it?`
            );
            if (restore) {
              setPlayers(parsed);
            } else {
              localStorage.removeItem("players");
            }
          }
        } catch {
          console.warn("Invalid localStorage data, clearing");
          localStorage.removeItem("players");
        }
      }
    }
  }, []);

  // ✅ Auto-save players whenever they change
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("players", JSON.stringify(players));
    }
  }, [players]);

  // ✅ Warn on page reload / close
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (players.length > 0) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [players]);

  // ✅ Confirm before going back
  useEffect(() => {
    const handlePopState = () => {
      if (players.length > 0) {
        const confirmLeave = window.confirm(
          "⚠️ You have unsaved players. Do you really want to leave? Your data is saved locally but leaving may interrupt your work."
        );
        if (!confirmLeave) {
          router.push(window.location.pathname); // stay on same page
        }
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [players, router]);

  const handleChange = (field: keyof Player, value: any) => {
    if (field === "weight") {
      if (value === "" || isNaN(value)) {
        setForm({ ...form, weight: 0 });
        setWeightError("Weight is required");
        return;
      }
      const numValue = Math.round(parseFloat(value) * 100) / 100;
      setForm({ ...form, weight: numValue });
      setWeightError("");
    } else {
      setForm({ ...form, [field]: value });
    }
  };

  const handleDOBChange = (value: string) => {
    const formatted = autoFormatDOB(value);
    setForm({ ...form, dob: formatted });

    if (formatted.length === 10 && !isValidDOB(formatted)) {
      setDobError("DOB must be in DD/MM/YYYY and valid date.");
    } else {
      setDobError("");
    }
  };

  const clearForm = () => {
    setForm({
      name: "",
      dob: "",
      teamOrDistrict: "",
      gender: "Men",
      youth: "",
      senior: "",
      weight: 0,
    });
    setDobError("");
    setWeightError("");
  };

  const savePlayer = () => {
    if (!form.name || !form.dob || !form.teamOrDistrict || !form.weight) {
      alert("Fill all fields");
      return;
    }
    if (!isValidDOB(form.dob)) {
      setDobError("Please enter a valid DOB in DD/MM/YYYY format.");
      return;
    }
    setPlayers([...players, form]);
    clearForm();
  };

  const deletePlayer = (index: number) => {
    const updated = [...players];
    updated.splice(index, 1);
    setPlayers(updated);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-slate-200">
      <div className="max-w-7xl mx-auto py-10 px-6 grid grid-cols-1 md:grid-cols-2 gap-10 animate-fade-in">
        {/* Left Form */}
        <div className="bg-white rounded-2xl p-6 shadow-2xl border-t-4 border-indigo-400">
          <h2 className="text-2xl font-bold mb-4 text-indigo-600">Add Player</h2>

          <input
            placeholder="Name"
            value={form.name}
            onChange={(e) => handleChange("name", e.target.value)}
            className="input-style"
          />

          <input
            placeholder="DOB (DD/MM/YYYY)"
            value={form.dob}
            onChange={(e) => handleDOBChange(e.target.value)}
            className="input-style"
          />
          {dobError && <p className="text-red-500 text-sm">{dobError}</p>}

          <input
            placeholder={compLevel === "District" ? "Team" : "District"}
            value={form.teamOrDistrict}
            onChange={(e) => handleChange("teamOrDistrict", e.target.value)}
            className="input-style"
          />

          {/* Gender */}
          <div className="flex items-center gap-4 mt-4">
            <span className="text-gray-700 font-semibold">Gender:</span>
            {["Men", "Women"].map((g) => (
              <label
                key={g}
                className={`radio-tab ${
                  form.gender === g ? "radio-tab-active" : ""
                }`}
              >
                <input
                  type="radio"
                  checked={form.gender === g}
                  onChange={() => handleChange("gender", g as "Men" | "Women")}
                />
                {g}
              </label>
            ))}
          </div>

          {/* Youth */}
          <div className="mt-4">
            <label className="text-gray-700 font-semibold">Youth:</label>
            <div className="flex gap-3 mt-2">
              {["Right", "Left", "Both"].map((side) => (
                <label
                  key={side}
                  className={`radio-tab ${
                    form.youth === side ? "radio-tab-active" : ""
                  }`}
                >
                  <input
                    type="radio"
                    checked={form.youth === side}
                    onChange={() => handleChange("youth", side as any)}
                  />
                  {side}
                </label>
              ))}
            </div>
          </div>

          {/* Senior */}
          <div className="mt-4">
            <label className="text-gray-700 font-semibold">Senior:</label>
            <div className="flex gap-3 mt-2">
              {["Right", "Left", "Both"].map((side) => (
                <label
                  key={side}
                  className={`radio-tab ${
                    form.senior === side ? "radio-tab-active" : ""
                  }`}
                >
                  <input
                    type="radio"
                    checked={form.senior === side}
                    onChange={() => handleChange("senior", side as any)}
                  />
                  {side}
                </label>
              ))}
            </div>
          </div>

          <input
            placeholder="Weight (e.g., 73.45)"
            type="number"
            step="0.01"
            value={form.weight || ""}
            onChange={(e) => handleChange("weight", e.target.value)}
            className="input-style"
          />
          {weightError && <p className="text-red-500 text-sm">{weightError}</p>}

          <div className="flex gap-4 mt-4">
            <button onClick={savePlayer} className="btn-green">
              Save
            </button>
            <button onClick={clearForm} className="btn-gray">
              Clear
            </button>
          </div>
        </div>

        {/* Right List */}
        <div className="bg-white rounded-2xl p-6 shadow-2xl border-t-4 border-emerald-400">
          <h2 className="text-2xl font-bold mb-4 text-emerald-600">
            Added Players
          </h2>
          <ul className="h-[400px] overflow-y-scroll border border-gray-200 rounded-lg p-4">
            {players.map((p, i) => (
              <li
                key={i}
                className="relative group py-2 border-b last:border-b-0 text-gray-700 font-medium"
              >
                {p.name}{" "}
                <span className="text-sm text-gray-500">
                  ({p.teamOrDistrict})
                </span>
                <div className="absolute z-10 left-40 top-0 ml-2 w-64 bg-white border border-gray-300 rounded-lg shadow-lg p-4 text-sm text-gray-700 hidden group-hover:block">
                  <button
                    onClick={() => deletePlayer(i)}
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                    title="Delete Player"
                  >
                    <X size={16} />
                  </button>

                  <div>
                    <strong>DOB:</strong> {p.dob}
                  </div>
                  <div>
                    <strong>Gender:</strong> {p.gender}
                  </div>
                  <div>
                    <strong>Weight:</strong> {p.weight.toFixed(2)} kg
                  </div>
                  <div>
                    <strong>Youth:</strong> {p.youth || "None"}
                  </div>
                  <div>
                    <strong>Senior:</strong> {p.senior || "None"}
                  </div>
                  <div>
                    <strong>
                      {compLevel === "District" ? "Team" : "District"}:
                    </strong>{" "}
                    {p.teamOrDistrict}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <button
            onClick={() => {
              if (players.length === 0)
                return alert("No players to generate fixture");
              generateCSV(players);
              setCsvGenerated(true);
            }}
            className="mt-6 btn-blue w-full"
          >
            Generate Fixture CSVs
          </button>

          {csvGenerated && (
            <button
              onClick={() => (window.location.href = "/dashboard")}
              className="mt-4 btn-indigo w-full"
            >
              Go to Dashboard
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
