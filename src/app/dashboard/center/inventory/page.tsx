"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Package, Plus, AlertTriangle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import type { ProductItem } from "@/types/saas";

export default function InventoryPage() {
  const { center, profile } = useSaaSAuth();
  const franchiseId = profile?.center_id || center?.id || null;

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [category, setCategory] = useState("PVC & Print Stock");
  const [purchasePrice, setPurchasePrice] = useState("20");
  const [sellingPrice, setSellingPrice] = useState("50");
  const [stockQty, setStockQty] = useState("25");
  const [minAlert, setMinAlert] = useState("5");
  const [toast, setToast] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("products")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    setProducts((data as ProductItem[]) || []);
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.from("products").insert([
      {
        franchise_id: franchiseId,
        sku: sku.trim() || `SKU-${Date.now().toString().slice(-5)}`,
        barcode: barcode.trim() || null,
        product_name: name.trim(),
        category_name: category,
        purchase_price: Number(purchasePrice) || 0,
        selling_price: Number(sellingPrice) || 0,
        stock_quantity: Number(stockQty) || 0,
        min_stock_alert: Number(minAlert) || 5,
      },
    ]);
    if (!error) {
      setToast(`✅ Product '${name}' added to inventory.`);
      setName("");
      setSku("");
      setBarcode("");
      await loadProducts();
    }
  }

  async function adjustStock(p: ProductItem, delta: number) {
    const supabase = createClient();
    if (!supabase) return;
    const nextQty = Math.max(0, Number(p.stock_quantity) + delta);
    await supabase.from("products").update({ stock_quantity: nextQty }).eq("id", p.id);
    await supabase.from("stock_movements").insert([
      {
        franchise_id: p.franchise_id,
        product_id: p.id,
        movement_type: delta > 0 ? "purchase_in" : "sale_out",
        quantity_delta: delta,
      },
    ]);
    await loadProducts();
  }

  const lowStockCount = products.filter((p) => p.stock_quantity <= p.min_stock_alert).length;

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-extrabold text-[#009e49] uppercase">
          INVENTORY &amp; E-COMMERCE DISTRIBUTION • സ്റ്റോക്ക് &amp; ഉൽപ്പന്നങ്ങൾ
        </span>
        <h1 className="text-2xl font-extrabold text-[#001f5c]">
          Products, SKU/Barcode Stock &amp; Franchise Distribution
        </h1>
      </div>

      {lowStockCount > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-extrabold inline-flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span>{lowStockCount} product(s) are at or below minimum stock alert level!</span>
        </div>
      )}

      {toast && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-3">
          <h2 className="text-base font-extrabold text-[#001f5c] inline-flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#009e49]" /> Add Product / Supply SKU
          </h2>
          <form onSubmit={handleAddProduct} className="space-y-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Product Name (e.g., Blank PVC Cards Pack 100)"
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="SKU Code"
                className="rounded-xl border px-3 py-2 text-xs font-mono"
              />
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Barcode (Optional)"
                className="rounded-xl border px-3 py-2 text-xs font-mono"
              />
            </div>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="w-full rounded-xl border px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500">Purchase ₹</label>
                <input
                  type="number"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  className="w-full rounded-xl border px-3 py-1.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Selling ₹</label>
                <input
                  type="number"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full rounded-xl border px-3 py-1.5 text-sm font-bold"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500">Opening Stock</label>
                <input
                  type="number"
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className="w-full rounded-xl border px-3 py-1.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Min Alert Qty</label>
                <input
                  type="number"
                  value={minAlert}
                  onChange={(e) => setMinAlert(e.target.value)}
                  className="w-full rounded-xl border px-3 py-1.5 text-sm font-bold"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm"
            >
              Add Product
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
          <h2 className="text-base font-extrabold text-[#001f5c] mb-3 inline-flex items-center gap-2">
            <Package className="w-5 h-5 text-[#003da5]" /> Product Stock Catalog ({products.length})
          </h2>
          {products.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No inventory products added yet.</p>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b text-slate-600">
                  <th className="py-2.5 px-3">SKU &amp; Product</th>
                  <th className="py-2.5 px-3">Purchase / Sell</th>
                  <th className="py-2.5 px-3">Stock</th>
                  <th className="py-2.5 px-3">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {products.map((p) => {
                  const low = p.stock_quantity <= p.min_stock_alert;
                  return (
                    <tr key={p.id}>
                      <td className="py-2.5 px-3">
                        <div className="font-extrabold text-[#001f5c]">{p.product_name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {p.sku} • {p.category_name}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        ₹{Number(p.purchase_price).toFixed(0)} /{" "}
                        <strong className="text-emerald-700">₹{Number(p.selling_price).toFixed(0)}</strong>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                            low ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {p.stock_quantity} {low ? "(LOW)" : ""}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustStock(p, 1)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-extrabold"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustStock(p, -1)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 font-extrabold"
                        >
                          -1
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
