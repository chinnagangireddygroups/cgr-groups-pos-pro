import React, { useMemo, useState } from "react";
import { MenuItem } from "../../types";

interface Props {
  items: MenuItem[];
  branchCode: string;
  onAdd: (item: MenuItem) => void;
}

export function MenuGrid({ items, branchCode, onAdd }: Props) {
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");

  const branchItems = useMemo(
    () => items.filter((i) => !i.branchCodes?.length || i.branchCodes.includes(branchCode)),
    [items, branchCode]
  );

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(branchItems.map((i) => i.category)))],
    [branchItems]
  );

  const filtered = useMemo(() => {
    return branchItems.filter((item) => {
      const matchCat = category === "ALL" || item.category === category;
      const matchQ = !query.trim() || item.name.toLowerCase().includes(query.trim().toLowerCase());
      return matchCat && matchQ;
    });
  }, [branchItems, category, query]);

  return (
    <section className="pos-card" style={{ padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: "-0.015em" }}>
            Branch Menu • <span className="font-mono-num">{branchCode}</span>
          </h2>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{filtered.length} dishes available for this branch</div>
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search dish..."
          className="pos-input"
          style={{ minWidth: 210 }}
        />
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {categories.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className="pos-btn"
              style={{
                borderRadius: 999,
                padding: "6px 13px",
                background: active ? "#0f172a" : "#f8fafc",
                color: active ? "#ffffff" : "#334155",
                borderColor: active ? "#0f172a" : "#cbd5e1"
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(185px, 1fr))", gap: 12 }}>
        {filtered.map((item) => (
          <button key={item.id} onClick={() => onAdd(item)} className="pos-dish-card">
            <div>
              {item.imageDataUrl && (
                <img
                  src={item.imageDataUrl}
                  alt={item.name}
                  style={{ width: "100%", height: 92, objectFit: "cover", borderRadius: 8, marginBottom: 8 }}
                />
              )}
              <span className={`pos-veg-pill ${item.isVeg ? "veg" : "nonveg"}`}>
                {item.isVeg ? "VEG" : "NON-VEG"}
              </span>
              <div style={{ fontWeight: 700, fontSize: 14.5, marginTop: 8, lineHeight: 1.3, color: "#0f172a" }}>
                {item.name}
              </div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 3 }}>{item.category}</div>
            </div>
            <div className="font-mono-num" style={{ fontWeight: 700, fontSize: 15, color: "#c2410c", marginTop: 4 }}>
              ₹{item.price.toFixed(2)}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}