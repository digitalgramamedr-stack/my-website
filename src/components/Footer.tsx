import React from "react";
import Link from "next/link";
import { MapPin, Phone, Mail, MessageCircle } from "lucide-react";
import { HQ_INFO } from "@/lib/constants";

export default function Footer() {
  return (
    <footer className="bg-[#001f5c] text-white pt-12 pb-8 mt-16">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/15">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src="/assets/dg-logo.png"
                alt="Digital Gramam Logo"
                className="w-12 h-12 rounded-xl bg-white p-1.5 object-contain"
              />
              <div>
                <h3 className="text-lg font-extrabold whitespace-nowrap">
                  ഡിജിറ്റൽ ഗ്രാമം <span className="text-emerald-400">CSC</span>
                </h3>
                <p className="text-xs text-blue-200">
                  ഓണർ: {HQ_INFO.ownerMl} ({HQ_INFO.ownerEn}) • Edakkalathur HQ
                </p>
              </div>
            </div>
            <p className="text-sm text-blue-100/85 max-w-lg leading-relaxed">
              കേരളത്തിലെ വില്ലേജ് ഓഫീസ്, കെ-സ്മാർട്ട്, പൗര സേവനങ്ങൾ, സ്കോളർഷിപ്പുകൾ, ഡിജി പ്രിന്റ് കസ്റ്റം പ്രിന്റിംഗ്, കൂടാതെ സംസ്ഥാനത്തുടനീളം ഫ്രാഞ്ചൈസി &amp; B2B പ്രിന്റിംഗ് ശൃംഖല.
            </p>
            <div className="flex flex-wrap gap-4 text-xs text-blue-200 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                {HQ_INFO.addressMl}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-extrabold text-sm uppercase tracking-wider text-emerald-300">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm text-blue-100">
              <li>
                <Link href="/" className="hover:text-emerald-300 transition">
                  ഹോം &amp; സേവനങ്ങൾ (Services)
                </Link>
              </li>
              <li>
                <Link href="/franchise" className="hover:text-emerald-300 transition">
                  ഫ്രാഞ്ചൈസി തുടങ്ങാം (Franchise)
                </Link>
              </li>
              <li>
                <Link href="/branches" className="hover:text-emerald-300 transition">
                  ഞങ്ങളുടെ ശാഖകൾ (Branch Locator)
                </Link>
              </li>
              <li>
                <Link href="/partner" className="hover:text-emerald-300 transition">
                  Partner B2B Portal
                </Link>
              </li>
              <li>
                <Link href="/admin/franchise" className="hover:text-emerald-300 transition">
                  HQ Admin Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-extrabold text-sm uppercase tracking-wider text-emerald-300">
              Edakkalathur HQ Contact
            </h4>
            <div className="space-y-2 text-sm text-blue-100">
              <a
                href={`tel:${HQ_INFO.phone}`}
                className="flex items-center gap-2 hover:text-emerald-300"
              >
                <Phone className="w-4 h-4 text-emerald-400" />
                <span>{HQ_INFO.phoneDisplay}</span>
              </a>
              <a
                href={`https://wa.me/${HQ_INFO.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-emerald-300"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>{HQ_INFO.whatsappDisplay}</span>
              </a>
              <a
                href={`mailto:${HQ_INFO.email}`}
                className="flex items-center gap-2 hover:text-emerald-300 break-all"
              >
                <Mail className="w-4 h-4 text-emerald-400" />
                <span>{HQ_INFO.email}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-blue-200/75">
          <span>
            &copy; {new Date().getFullYear()} Digital Gramam CSC &amp; DigiPrint (Edakkalathur HQ). All Rights Reserved.
          </span>
          <span>Powered by Next.js App Router + Supabase B2B Network</span>
        </div>
      </div>
    </footer>
  );
}
