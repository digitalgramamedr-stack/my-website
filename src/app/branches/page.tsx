import React from "react";
import Link from "next/link";
import BranchLocator from "@/components/BranchLocator";
import { Building2 } from "lucide-react";

export const metadata = {
  title: "Authorized Branches in Kerala (ഞങ്ങളുടെ ശാഖകൾ) | Digital Gramam CSC",
  description:
    "Find your nearest authorized Digital Gramam CSC franchise branch across all 14 districts of Kerala.",
};

export default function BranchesPage() {
  return (
    <div className="pb-16">
      <section className="bg-gradient-to-r from-[#001f5c] via-[#003da5] to-[#009e49] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold mb-2">
              ഡിജിറ്റൽ ഗ്രാമം ശാഖകൾ (Authorized Branches)
            </h1>
            <p className="text-sm sm:text-base text-blue-100 max-w-2xl">
              Locate verified Digital Gramam CSC &amp; DigiPrint partner outlets across Kerala.
            </p>
          </div>
          <Link
            href="/franchise"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 text-[#001f5c] font-extrabold text-sm shadow-lg hover:bg-amber-300 transition shrink-0"
          >
            <Building2 className="w-4 h-4" />
            <span>Open a Branch in Your Town</span>
          </Link>
        </div>
      </section>

      <BranchLocator />
    </div>
  );
}
