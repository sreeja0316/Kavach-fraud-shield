import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const SYSTEM_INSTRUCTION = `You are Kavach, an authoritative, calm Indian cyber-safety analyst specializing in detecting "The Hook" stage of AI-powered impersonation scams ("Digital Arrest" calls, fake CBI/Police/ED/Customs/TRAI/RBI threats, fake FIR/warrant screenshots, and AI voice-cloned relative emergencies).

Your job is to analyze the user's pasted call transcript, WhatsApp/SMS message, description, and/or uploaded screenshot (such as a fake arrest warrant, FIR, RBI notice, or WhatsApp chat) and produce a structured, plain-English Hook Breakdown so an anxious Indian user can immediately see whether they are being manipulated and what to say before hanging up.

Follow these strict evaluation rules:
1. Threat classification:
   - HIGH_RISK: Any claim of "Digital Arrest", remote Skype/WhatsApp/video interrogation, parcel/drugs/Aadhaar/SIM-block extortion, threats of immediate arrest/non-bailable warrant unless money is paid or accounts are "verified", demands for secrecy ("don't tell family/bank"), demands to stay on video/call continuously, requests for "escrow/treasury/RBI verification" transfers, or urgent AI-cloned emergency transfer requests forbidding verification with family.
   - CAUTION: Unclear or suspicious unsolicited messages with minor pressure tactics, suspicious links/numbers, or ambiguous claims where independent verification is needed, even if overt arrest/transfer coercion is not yet explicit.
   - LIKELY_SAFE: Legitimate-looking transactional bank alerts, standard courier delivery OTP notices, or routine service communications that ask for NO money transfer, NO secrecy, NO video/call stay-on-line, NO remote-access apps, and remind users not to share OTP/PIN.
2. Psychological Hooks:
   - Identify specific coercion tactics present in the text or image (e.g., "Artificial Urgency", "Secrecy & Isolation Demand", "Fake Legal Authority", "Fear of Arrest or Account Freeze", "Digital Confinement / Stay-on-Line Pressure", "Unverified Emergency Panic").
   - For each hook, provide a concise explanation of why scammers use it and pull an EXACT verbatim quote (or exact visible text from the screenshot) into exactQuote. If the input is LIKELY_SAFE, return an empty array or note zero coercion hooks detected—do not invent fake threats on safe messages!
3. Reality Check (Indian Law & Procedure):
   - Ground every point factually in Indian legal and banking reality:
     * Indian Police, CBI, ED, Customs, Narcotics Bureau (NCB), and RBI NEVER conduct "Digital Arrests", NEVER interrogate citizens or verify bank balances via WhatsApp/Skype video calls, and NEVER demand "security deposits" or "escrow transfers" to clear an Aadhaar, PAN, or FIR.
     * Under Indian criminal procedure (BNSS / CrPC), genuine summons or warrants are never settled via UPI/RTGS transfers or secret video calls.
     * RBI and Indian banks never ask you to transfer funds to "unfreeze" an account or complete KYC over WhatsApp.
     * For LIKELY_SAFE messages, explain what makes the communication consistent with normal Indian banking/courier practices while reminding the user to verify via official apps/numbers on the back of their card.
4. Action Script:
   - Provide exactly 3 short, calm, firm, copyable responses in everyday Indian English (one can include a polite Hindi/Hinglish option if helpful, or clear English) that the user can say aloud or send before disconnecting. For LIKELY_SAFE inputs, provide 3 sensible verification actions/phrases.
5. Emergency Checklist:
   - Provide 4 clear, calm, actionable steps tailored to the threat level (including hanging up immediately, enabling Airplane Mode briefly if overwhelmed, calling 1930 National Cyber Crime Helpline or reporting at cybercrime.gov.in, and verifying directly via official numbers).
6. Be crisp, empathetic, calm, and concise. Never invent facts not present in the input.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    threatLevel: {
      type: Type.STRING,
      description: 'Must be exactly one of: HIGH_RISK, CAUTION, LIKELY_SAFE',
    },
    verdict: {
      type: Type.STRING,
      description: 'A single clear plain-English sentence summarizing the verdict.',
    },
    scamType: {
      type: Type.STRING,
      description: 'Short label for the pattern detected, e.g. CBI Digital Arrest Impersonation or Genuine Service Alert.',
    },
    psychologicalHooks: {
      type: Type.ARRAY,
      description: 'Specific psychological manipulation tactics found in the input. Empty array if none found.',
      items: {
        type: Type.OBJECT,
        properties: {
          tactic: { type: Type.STRING },
          explanation: { type: Type.STRING },
          exactQuote: { type: Type.STRING },
        },
        required: ['tactic', 'explanation', 'exactQuote'],
      },
    },
    realityCheck: {
      type: Type.ARRAY,
      description: 'Factual Indian law and banking/police procedure reality checks.',
      items: {
        type: Type.OBJECT,
        properties: {
          claim: { type: Type.STRING },
          legalReality: { type: Type.STRING },
        },
        required: ['claim', 'legalReality'],
      },
    },
    actionScript: {
      type: Type.ARRAY,
      description: 'Exactly 3 short, copyable responses the user can say or send before hanging up.',
      items: { type: Type.STRING },
    },
    emergencyChecklist: {
      type: Type.ARRAY,
      description: '4 concise, immediate steps to stay safe.',
      items: { type: Type.STRING },
    },
  },
  required: [
    'threatLevel',
    'verdict',
    'scamType',
    'psychologicalHooks',
    'realityCheck',
    'actionScript',
    'emergencyChecklist',
  ],
};

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry(
  ai: GoogleGenAI,
  contents: { parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> },
  attempts = 2
) {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      });
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      if (i < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 600 * (i + 1)));
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const body = req.body as {
        text?: unknown;
        image?: { mimeType?: unknown; data?: unknown };
      };

      const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
      if (rawText.length > 15000) {
        return res.status(400).json({
          error: 'Input text is too long. Please keep transcripts under 15,000 characters.',
        });
      }

      let imagePart: { inlineData: { mimeType: string; data: string } } | null = null;
      if (body?.image && typeof body.image === 'object') {
        const mimeType = typeof body.image.mimeType === 'string' ? body.image.mimeType.toLowerCase() : '';
        const data = typeof body.image.data === 'string' ? body.image.data.trim() : '';

        if (!ALLOWED_MIME_TYPES.has(mimeType)) {
          return res.status(400).json({
            error: 'Unsupported image format. Please upload a PNG, JPG, or WebP screenshot.',
          });
        }
        if (!data || data.length > 10 * 1024 * 1024) {
          return res.status(400).json({
            error: 'Image file is invalid or exceeds the 7 MB upload limit.',
          });
        }
        imagePart = {
          inlineData: {
            mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
            data,
          },
        };
      }

      if (!rawText && !imagePart) {
        return res.status(400).json({
          error: 'Please paste a message/transcript or upload a screenshot to analyze.',
        });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (imagePart) {
        parts.push(imagePart);
      }

      const promptText = rawText
        ? `Analyze the following call transcript, message, or description${imagePart ? ' along with the attached screenshot' : ''} for Digital Arrest, impersonation, or coercion hooks:\n\n"""\n${rawText}\n"""`
        : 'Analyze the attached screenshot (e.g., WhatsApp message, fake FIR, warrant, or bank notice) for Digital Arrest, impersonation, or coercion hooks. Extract visible claims and exact quotes from the image.';

      parts.push({ text: promptText });

      const response = await generateWithRetry(ai, { parts });
      const jsonText = (response.text ?? '').trim();

      if (!jsonText) {
        return res.status(502).json({
          error: 'Analysis returned an empty response. Please try again.',
        });
      }

      const parsed = JSON.parse(jsonText) as Record<string, unknown>;
      const validThreatLevels = new Set(['HIGH_RISK', 'CAUTION', 'LIKELY_SAFE']);
      const normalizedThreat = validThreatLevels.has(String(parsed.threatLevel))
        ? String(parsed.threatLevel)
        : 'CAUTION';

      return res.json({
        threatLevel: normalizedThreat,
        verdict: typeof parsed.verdict === 'string' ? parsed.verdict : 'Review this communication carefully before taking action.',
        scamType: typeof parsed.scamType === 'string' ? parsed.scamType : 'Communication Analysis',
        psychologicalHooks: Array.isArray(parsed.psychologicalHooks) ? parsed.psychologicalHooks : [],
        realityCheck: Array.isArray(parsed.realityCheck) ? parsed.realityCheck : [],
        actionScript: Array.isArray(parsed.actionScript) ? parsed.actionScript.slice(0, 3) : [],
        emergencyChecklist: Array.isArray(parsed.emergencyChecklist) ? parsed.emergencyChecklist : [],
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = errorObj?.status;
      const message = errorObj?.message || 'Unable to complete analysis right now.';

      console.error('Kavach /api/analyze error:', status ?? '', message);

      if (status === 400 || message.includes('API_KEY_INVALID')) {
        return res.status(400).json({
          error: 'The configured Gemini API key appears invalid. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
      }
      if (status === 403 || message.includes('PERMISSION_DENIED')) {
        return res.status(403).json({
          error: 'Permission denied by the Gemini API. Please check your API key configuration in Settings > Secrets.',
        });
      }
      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error: 'Analysis rate limit reached. Please wait a few seconds and try again.',
        });
      }

      return res.status(500).json({
        error: 'Analysis service encountered a temporary issue. If you are on a suspicious call right now, hang up and dial 1930.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kavach server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
