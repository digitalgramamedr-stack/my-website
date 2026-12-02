"use client";

import React, { useState } from "react";
import { ExternalLink, Download, Copy, Check, Globe, FileText } from "lucide-react";
import { DTP_DOWNLOAD_TEMPLATES, PARTNER_PORTAL_DIRECTORY } from "@/lib/constants";

export default function PartnerResourcesPage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function handleDownload(filename: string, content: string) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopy(id: string, content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard errors
    }
  }

  return (
    <div className="space-y-8">
      {/* Quick-Access Portal Directory */}
      <section className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#003da5] flex items-center justify-center">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#001f5c]">
              Quick-Access Government &amp; Utility Portal Directory
            </h2>
            <p className="text-xs text-slate-500">
              One-click daily operational links for Digital Gramam Franchise Operators
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PARTNER_PORTAL_DIRECTORY.map((portal) => (
            <a
              key={portal.name}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:bg-white hover:border-[#009e49] hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#003da5] text-[10px] font-extrabold">
                    {portal.category}
                  </span>
                  <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-[#009e49]" />
                </div>
                <h3 className="font-extrabold text-sm text-[#001f5c] group-hover:text-[#009e49]">
                  {portal.name}
                </h3>
                <p className="text-xs font-semibold text-emerald-700 mt-0.5">{portal.ml}</p>
              </div>
              <p className="text-[11px] text-slate-600 mt-2.5 pt-2 border-t border-slate-200/70">
                {portal.tip}
              </p>
            </a>
          ))}
        </div>
      </section>

      {/* Downloadable Malayalam/English DTP & Branding Templates */}
      <section className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#009e49] flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#001f5c]">
              Downloadable DTP Templates &amp; Shop Flex / Poster Brand Kit
            </h2>
            <p className="text-xs text-slate-500">
              Ready-to-use Malayalam/English Agreements, Affidavits, NOC Letters &amp; Digital Gramam Signboard Guidelines
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DTP_DOWNLOAD_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#009e49] text-[10px] font-extrabold">
                    {tpl.category}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">{tpl.format}</span>
                </div>
                <h3 className="font-extrabold text-sm text-[#001f5c] mb-2">{tpl.title}</h3>
                <pre className="text-[11px] bg-white border border-slate-200 rounded-xl p-3 max-h-36 overflow-y-auto whitespace-pre-wrap font-sans text-slate-700">
                  {tpl.content}
                </pre>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(tpl.id, tpl.content)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#003da5] text-white text-xs font-extrabold hover:opacity-95"
                >
                  <Download className="w-3.5 h-3.5" /> Download Template
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(tpl.id, tpl.content)}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-extrabold hover:bg-emerald-50"
                >
                  {copiedId === tpl.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#009e49]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
