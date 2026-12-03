import React from "react";
import { MapPin, Phone, Mail, MessageCircle } from "lucide-react";
import { HQ_INFO } from "@/lib/constants";

export const metadata = {
  title: "Contact Us | DIGITAL GRAMAM PRIVATE LIMITED",
};

export default function ContactPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
      <div>
        <span className="text-xs font-extrabold text-[#009e49] uppercase">HEAD OFFICE CONTACT</span>
        <h1 className="text-3xl font-extrabold text-[#001f5c] mt-1">
          Contact DIGITAL GRAMAM PRIVATE LIMITED
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-6 border border-blue-900/10 shadow-sm space-y-2">
          <MapPin className="w-6 h-6 text-[#003da5]" />
          <h2 className="font-extrabold text-sm text-[#001f5c]">Head Office Address</h2>
          <p className="text-xs text-slate-600">{HQ_INFO.addressEn}</p>
          <p className="text-xs text-slate-500">{HQ_INFO.addressMl}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-blue-900/10 shadow-sm space-y-2.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-[#001f5c]">
            <Phone className="w-4 h-4 text-[#009e49]" />
            <a href={`tel:${HQ_INFO.phone}`}>{HQ_INFO.phoneDisplay}</a>
          </div>
          <div className="flex items-center gap-2 font-bold text-emerald-700">
            <MessageCircle className="w-4 h-4" />
            <a href={`https://wa.me/${HQ_INFO.whatsapp}`} target="_blank" rel="noopener noreferrer">
              WhatsApp: {HQ_INFO.whatsappDisplay}
            </a>
          </div>
          <div className="flex items-center gap-2 font-bold text-[#003da5]">
            <Mail className="w-4 h-4" />
            <a href={`mailto:${HQ_INFO.email}`}>{HQ_INFO.email}</a>
          </div>
        </div>
      </div>
    </div>
  );
}
