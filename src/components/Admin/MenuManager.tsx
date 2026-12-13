import React, { useEffect, useMemo, useState } from "react";
import { BranchInfo, MenuItem } from "../../types";

interface Props {
  items: MenuItem[];
  branches?: BranchInfo[];
  branchCode?: string;
  onSaveItems: (next: MenuItem[]) => void;
}

export function MenuManager({ items, branches = [], branchCode, onSaveItems }: Props) {
  const allBranchCodes = useMemo(
    () => (branches.length ? branches.map((b) => b.code) : ["CGR-TPT", "CGR-BLR"]),
    [branches]
  );

  const [viewBranch, setViewBranch] = useState<string>(branchCode || "ALL");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("South Indian Tiffins");
  const [price, setPrice] = useState("");
  const [isVeg, setIsVeg] = useState(true);
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [selectedBranches, setSelectedBranches] = useState<string[]>(
    branchCode ? [branchCode] : viewBranch && viewBranch !== "ALL" ? [viewBranch] : allBranchCodes
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editIsVeg, setEditIsVeg] = useState(true);
  const [editImageDataUrl, setEditImageDataUrl] = useState<string | undefined>(undefined);
  const [editBranches, setEditBranches] = useState<string[]>([]);

  useEffect(() => {
    if (branchCode) {
      setViewBranch(branchCode);
      setSelectedBranches([branchCode]);
    } else if (allBranchCodes.length) {
      setSelectedBranches((prev) => (prev.length ? prev : allBranchCodes));
    }
  }, [branchCode, allBranchCodes]);

  function readImageFile(file: File, onLoaded: (dataUrl: string) => void) {
    const reader = new FileReader();
    reader.onload = () => {
      onLoaded(String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  }

  function handleNewImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    readImageFile(file, (url) => setImageDataUrl(url));
  }

  function handleEditImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    readImageFile(file, (url) => setEditImageDataUrl(url));
  }

  function toggleBranch(code: string) {
    if (branchCode) return;
    setSelectedBranches((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  function toggleEditBranch(code: string) {
    if (branchCode) return;
    setEditBranches((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  function addDish(e: React.FormEvent) {
    e.preventDefault();
    const numericPrice = Number(price);
    const targetBranches = branchCode
      ? [branchCode]
      : selectedBranches.length
      ? selectedBranches
      : allBranchCodes;
    if (!name.trim() || !numericPrice || numericPrice <= 0) return;

    const prefix = category.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "ITM");
    const newItem: MenuItem = {
      id: `${prefix}-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      category: category.trim() || "General",
      price: numericPrice,
      gstRate: 5,
      isVeg,
      branchCodes: targetBranches,
      imageDataUrl
    };
    onSaveItems([...items, newItem]);
    setName("");
    setPrice("");
    setImageDataUrl(undefined);
  }

  function startEdit(item: MenuItem) {
    setEditingId(item.id);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditPrice(String(item.price));
    setEditIsVeg(item.isVeg);
    setEditImageDataUrl((item.imageDataUrl || (item as any).image_data_url || ""));
    setEditBranches(item.branchCodes?.length ? item.branchCodes : [branchCode || allBranchCodes[0]]);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditName("");
    setEditCategory("");
    setEditPrice("");
    setEditImageDataUrl(undefined);
    setEditBranches([]);
  }

  function commitEdit(id: string) {
    const numericPrice = Number(editPrice);
    if (!editName.trim() || !numericPrice || numericPrice <= 0) return;
    const targetBranches = branchCode
      ? [branchCode]
      : editBranches.length
      ? editBranches
      : allBranchCodes;

    const updated = items.map((item) =>
      item.id === id
        ? {
            ...item,
            name: editName.trim(),
            category: editCategory.trim() || "General",
            price: numericPrice,
            isVeg: editIsVeg,
            branchCodes: targetBranches,
            imageDataUrl: editImageDataUrl
          }
        : item
    );
    onSaveItems(updated);
    setEditingId(null);
  }

  function shareAllItemsToBranch() {
    if (!branchCode) return;
    const next = items.map((item) => {
      const existing = Array.isArray(item?.branchCodes) ? item.branchCodes : [];
      if (existing.includes(branchCode)) return item;
      return { ...item, branchCodes: [...existing, branchCode] };
    });
    onSaveItems(next);
  }

  function assignAllToBranch(targetCode: string) {
    if (!targetCode) return;
    const next = items.map((item) => {
      const existing = Array.isArray(item?.branchCodes) ? item.branchCodes : [];
      if (existing.includes(targetCode)) return item;
      return { ...item, branchCodes: [...existing, targetCode] };
    });
    onSaveItems(next);
  }

  function removeDish(id: string) {
    if (editingId === id) cancelEdit();
    try {
      const storageKey = "cgr_pos_deleted_menu_ids_v1";
      const existingRaw = window.localStorage.getItem(storageKey);
      const existingList = existingRaw ? JSON.parse(existingRaw) : [];
      const nextSet = new Set<string>(Array.isArray(existingList) ? existingList.map((x) => String(x || "").trim()).filter(Boolean) : []);
      const cleanId = String(id || "").trim();
      if (cleanId) nextSet.add(cleanId);
      window.localStorage.setItem(storageKey, JSON.stringify(Array.from(nextSet)));
    } catch {}
    onSaveItems(items.filter((i) => i.id !== id));
  }

  const displayedItems = useMemo(() => {
    if (branchCode) return items.filter((i) => Array.isArray(i?.branchCodes) && i.branchCodes.includes(branchCode));
    if (viewBranch === "ALL") return items;
    return items.filter((i) => Array.isArray(i?.branchCodes) && i.branchCodes.includes(viewBranch));
  }, [items, branchCode, viewBranch]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1.65fr", gap: 16 }}>
      <form onSubmit={addDish} className="pos-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0, fontWeight: 800 }}>
          Add Dish {branchCode ? `(${branchCode})` : "(Branch-Wise)"}
        </h3>
        <div style={{ display: "grid", gap: 10 }}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Dish Name (e.g., Ghee Karam Idli)"
            className="pos-input"
          />
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="pos-input"
          />
          <input
            type="number"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price (₹)"
            className="pos-input font-mono-num"
          />

          <div>
            <label className="pos-btn pos-btn-outline" style={{ width: "100%", fontSize: 12.5 }}>
              {imageDataUrl ? "Change Dish Image" : "Upload Dish Image"}
              <input type="file" accept="image/*" onChange={handleNewImage} style={{ display: "none" }} />
            </label>
            {imageDataUrl && (
              <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 10 }}>
                <img
                  src={imageDataUrl}
                  alt="New dish preview"
                  style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 10, border: "1px solid #cbd5e1" }}
                />
                <button
                  type="button"
                  onClick={() => setImageDataUrl(undefined)}
                  className="pos-btn pos-btn-outline"
                  style={{ padding: "4px 9px", fontSize: 11.5 }}
                >
                  Remove Photo
                </button>
              </div>
            )}
          </div>

          {!branchCode && (
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 6 }}>
                Assign to Branches
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {allBranchCodes.map((code) => {
                  const checked = selectedBranches.includes(code);
                  return (
                    <label
                      key={code}
                      className="font-mono-num"
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        padding: "5px 10px",
                        borderRadius: 8,
                        border: `1px solid ${checked ? "#ea580c" : "#cbd5e1"}`,
                        background: checked ? "#fff7ed" : "#f8fafc",
                        color: checked ? "#c2410c" : "#334155",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBranch(code)}
                      />
                      {code}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <label style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
            <input type="checkbox" checked={isVeg} onChange={(e) => setIsVeg(e.target.checked)} />
            Vegetarian Item
          </label>
          <button type="submit" className="pos-btn pos-btn-accent" style={{ padding: 10 }}>
            Add Dish
          </button>
        </div>
      </form>

      <div className="pos-card" style={{ padding: 18 }}>
        {(() => {
          const targetBranch = branchCode || (viewBranch !== "ALL" ? viewBranch : "");
          if (!targetBranch) return null;
          const missingCount = items.filter(
            (i) => !Array.isArray(i?.branchCodes) || !i.branchCodes.includes(targetBranch)
          ).length;
          if (missingCount === 0) return null;
          return (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
                marginBottom: 12,
                padding: "10px 12px",
                borderRadius: 10,
                background: "#fff7ed",
                border: "1px solid #fed7aa"
              }}
            >
              <span style={{ fontSize: 12.5, color: "#9a3412", fontWeight: 600 }}>
                {missingCount} catalog dish(es) not assigned to {targetBranch} yet.
              </span>
              <button
                type="button"
                onClick={() => assignAllToBranch(targetBranch)}
                className="pos-btn pos-btn-accent"
                style={{ padding: "5px 11px", fontSize: 12 }}
              >
                Assign All {items.length} Dishes to {targetBranch}
              </button>
            </div>
          );
        })()}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontWeight: 800 }}>
            {branchCode
              ? `${branchCode} Menu`
              : viewBranch === "ALL"
              ? "All Branch Menus"
              : `${viewBranch} Branch Menu`}{" "}
            ({displayedItems.length})
          </h3>

          {!branchCode && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {["ALL", ...allBranchCodes].map((code) => {
                const active = viewBranch === code;
                return (
                  <button
                    type="button"
                    key={code}
                    onClick={() => setViewBranch(code)}
                    className="pos-btn font-mono-num"
                    style={{
                      padding: "5px 11px",
                      fontSize: 11.5,
                      background: active ? "#0f172a" : "#f8fafc",
                      color: active ? "#ffffff" : "#334155",
                      borderColor: active ? "#0f172a" : "#cbd5e1"
                    }}
                  >
                    {code === "ALL" ? "All Branches" : code}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ display: "grid", gap: 10 }}>
          {displayedItems.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                style={{
                  padding: "10px 12px",
                  border: `1px solid ${isEditing ? "#ea580c" : "#e2e8f0"}`,
                  borderRadius: 12,
                  background: isEditing ? "#fff7ed" : "#f8fafc",
                  display: "grid",
                  gap: 10
                }}
              >
                {isEditing ? (
                  <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8 }}>
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Dish Name"
                        className="pos-input"
                        style={{ padding: "7px 10px", fontSize: 12.5 }}
                      />
                      <input
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        placeholder="Category"
                        className="pos-input"
                        style={{ padding: "7px 10px", fontSize: 12.5 }}
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        placeholder="Price (₹)"
                        className="pos-input font-mono-num"
                        style={{ padding: "7px 10px", fontSize: 12.5 }}
                      />
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        {editImageDataUrl && (
                          <img
                            src={editImageDataUrl}
                            alt={editName}
                            style={{ width: 46, height: 46, objectFit: "cover", borderRadius: 8, border: "1px solid #cbd5e1" }}
                          />
                        )}
                        <label className="pos-btn pos-btn-outline" style={{ padding: "5px 10px", fontSize: 12 }}>
                          {editImageDataUrl ? "Replace Image" : "Add Image"}
                          <input type="file" accept="image/*" onChange={handleEditImage} style={{ display: "none" }} />
                        </label>
                        {editImageDataUrl && (
                          <button
                            type="button"
                            onClick={() => setEditImageDataUrl(undefined)}
                            className="pos-btn pos-btn-outline"
                            style={{ padding: "5px 9px", fontSize: 11.5 }}
                          >
                            Clear Image
                          </button>
                        )}
                        <label style={{ fontSize: 12.5, display: "flex", alignItems: "center", gap: 5 }}>
                          <input type="checkbox" checked={editIsVeg} onChange={(e) => setEditIsVeg(e.target.checked)} />
                          VEG
                        </label>
                      </div>

                      {!branchCode && (
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {allBranchCodes.map((code) => {
                            const checked = editBranches.includes(code);
                            return (
                              <label
                                key={code}
                                className="font-mono-num"
                                style={{
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  padding: "4px 8px",
                                  borderRadius: 7,
                                  border: `1px solid ${checked ? "#ea580c" : "#cbd5e1"}`,
                                  background: checked ? "#ffffff" : "#f1f5f9",
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleEditBranch(code)}
                                />
                                {code}
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                      <button type="button" onClick={() => commitEdit(item.id)} className="pos-btn pos-btn-accent" style={{ padding: "5px 12px", fontSize: 12 }}>
                        Save Dish
                      </button>
                      <button type="button" onClick={cancelEdit} className="pos-btn pos-btn-outline" style={{ padding: "5px 10px", fontSize: 12 }}>
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      {(item.imageDataUrl || (item as any).image_data_url || "") ? (
                        <img
                          src={(item.imageDataUrl || (item as any).image_data_url || "")}
                          alt={item.name}
                          style={{ width: 52, height: 52, objectFit: "cover", borderRadius: 10, border: "1px solid #cbd5e1", flexShrink: 0 }}
                        />
                      ) : (
                        <div
                          className="font-mono-num"
                          style={{
                            width: 52,
                            height: 52,
                            borderRadius: 10,
                            background: "#e2e8f0",
                            color: "#475569",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 11,
                            fontWeight: 700,
                            flexShrink: 0
                          }}
                        >
                          NO IMG
                        </div>
                      )}
                      <div>
                        <strong>{item.name}</strong>{" "}
                        <span style={{ fontSize: 12, color: "#64748b" }}>
                          • {item.category} • {((item.isVeg ?? (item as any).is_veg ?? (item as any).veg ?? true) ? "VEG" : "NON-VEG")} •{" "}
                          <span className="font-mono-num">{(item.branchCodes || []).join(", ")}</span>
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <strong className="font-mono-num">₹{item.price.toFixed(2)}</strong>
                      <button type="button" onClick={() => startEdit(item)} className="pos-btn pos-btn-outline" style={{ padding: "4px 10px", fontSize: 12 }}>
                        Edit
                      </button>
                      <button type="button" onClick={() => removeDish(item.id)} className="pos-btn pos-btn-outline" style={{ padding: "4px 9px", fontSize: 12 }}>
                        Remove
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {displayedItems.length === 0 && (
            <div style={{ color: "#64748b", fontSize: 13, padding: 14 }}>
              No dishes assigned to this branch yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}