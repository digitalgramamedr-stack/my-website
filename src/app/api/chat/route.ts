import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { HQ_INFO } from "@/lib/constants";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userMessage = String(body?.message || "").trim();

    if (!userMessage) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        reply: `**"${userMessage}"** സംബന്ധിച്ച കൂടുതൽ വിവരങ്ങൾക്ക് ഞങ്ങളെ നേരിട്ട് ബന്ധപ്പെടുക:\n- 📞 കോൾ: ${HQ_INFO.phoneDisplay}\n- 💬 വാട്സാപ്പ്: ${HQ_INFO.whatsappDisplay}\n- 📍 വിലാസം: ${HQ_INFO.addressMl}`,
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: userMessage,
      config: {
        systemInstruction: `നിങ്ങൾ ഡിജിറ്റൽ ഗ്രാമം CSC (${HQ_INFO.addressMl} | ഓണർ: ${HQ_INFO.ownerMl} | കോൾ: ${HQ_INFO.phoneDisplay} | വാട്സാപ്പ്: ${HQ_INFO.whatsappDisplay}) എന്ന ഓൺലൈൻ സേവന കേന്ദ്രത്തിന്റെയും ഫ്രാഞ്ചൈസി ശൃംഖലയുടെയും വിദഗ്ദ്ധനായ AI സഹായിയാണ്.
1. ഉപയോക്താവ് ഏത് ഭാഷയിൽ ചോദിച്ചാലും മറുപടി ലളിതവും സ്വാഭാവികവുമായ മലയാളത്തിൽ നൽകുക.
2. ഫ്രാഞ്ചൈസി അന്വേഷണങ്ങൾക്ക് Basic Partner Plan (₹6,999 + GST), Complete Startup Plan (₹14,999 + GST) എന്നിവയുടെ വിവരങ്ങൾ നൽകുക.
3. പുതിയ സർക്കാർ വിവരങ്ങൾക്കും രേഖകൾക്കും ഗൂഗിൾ സെർച്ച് ടൂൾ ഉപയോഗിച്ച് കൃത്യമായ പോയിന്റുകളായി ഉത്തരം നൽകുക.`,
        tools: [{ googleSearch: {} }],
      },
    });

    return NextResponse.json({
      reply:
        response.text ||
        "ക്ഷമിക്കണം, വിവരങ്ങൾ ലഭിക്കുന്നതിൽ ചെറിയ തടസ്സം നേരിട്ടു. ദയവായി വീണ്ടും ശ്രമിക്കുക.",
    });
  } catch (error) {
    console.error("Chatbot API error:", error);
    return NextResponse.json({
      reply: `ക്ഷമിക്കണം, തത്സമയ AI മറുപടി ലഭിക്കുന്നതിൽ തടസ്സം നേരിട്ടു. നേരിട്ട് ബന്ധപ്പെടുക: ${HQ_INFO.phoneDisplay} / WhatsApp: ${HQ_INFO.whatsappDisplay}`,
    });
  }
}
