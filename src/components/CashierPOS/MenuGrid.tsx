import React, { useMemo, useState } from "react";
import { MenuItem } from "../../types";

interface Props {
  items: MenuItem[];
  branchCode: string;
  onAdd: (item: MenuItem) => void;
}

function CategoryEmblem({ category }: { category: string }) {
  const c = category.toLowerCase();

  if (c.includes("biryani") || c.includes("rice")) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9a3412" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 13h14" />
        <path d="M7 13a5 5 0 0 1 10 0" />
        <path d="M12 5v2" />
        <path d="M4 17h16" />
      </svg>
    );
  }

  if (c.includes("tiffin") || c.includes("idli") || c.includes("dosa")) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#78350f" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="13" r="7" />
        <circle cx="10" cy="11.5" r="1.3" />
        <circle cx="14.2" cy="12" r="1.3" />
        <circle cx="12" cy="15.2" r="1.3" />
      </svg>
    );
  }

  if (c.includes("beverage") || c.includes("coffee") || c.includes("tea")) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#57534e" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 8h1a3 3 0 0 1 0 6h-1" />
        <path d="M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V8Z" />
        <path d="M8 4v1.5" />
        <path d="M12 4v1.5" />
      </svg>
    );
  }

  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#52525b" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 14h16" />
      <path d="M6 14a6 6 0 0 1 12 0" />
      <path d="M12 6v2" />
    </svg>
  );
}

export function MenuGrid({ items, branchCode, onAdd }: Props) {
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");

  const branchItems = useMemo(
    () => items.filter((i) => Array.isArray(i?.branchCodes) && i.branchCodes.includes(branchCode)),
    [items, branchCode]
  );

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(branchItems.map((i) => i.category)))],
    [branchItems]
  );

  const filtered = useMemo(() => {
    return branchItems.filter((item) => {
      const matchCat = category === "ALL" || item.category === category;
      const matchQ = !query.trim() || String(item?.name || "").toLowerCase().includes(query.trim().toLowerCase());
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
              {(item.imageDataUrl || (item as any).image_data_url || "") ? (
                <img
                  src={(item.imageDataUrl || (item as any).image_data_url || "")}
                  alt={item.name}
                  style={{ width: "100%", height: 92, objectFit: "cover", borderRadius: 8, marginBottom: 8 }}
                />
              ) : (
                <div
                  style={{
                    height: 36,
                    borderRadius: 8,
                    background: "linear-gradient(135deg, #faf7f2 0%, #f1ece1 100%)",
                    border: "1px solid #e7e0d3",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0 10px",
                    marginBottom: 8
                  }}
                >
                  <CategoryEmblem category={item.category} />
                  <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.06em", color: "#78716c", textTransform: "uppercase" }}>
                    CGR
                  </span>
                </div>
              )}
              <span className={`pos-veg-pill ${item.isVeg ? "veg" : "nonveg"}`}>
                {((item.isVeg ?? (item as any).is_veg ?? (item as any).veg ?? true) ? "VEG" : "NON-VEG")}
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