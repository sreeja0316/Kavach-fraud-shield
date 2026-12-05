import type { DemoScenario } from '../types';

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'cbi-digital-arrest',
    shortLabel: 'CBI "Digital Arrest" Video Call',
    category: 'Video Coercion',
    transcript: `Caller (Mumbai Cyber Crime / CBI): "Listen carefully. A FedEx parcel booked under your Aadhaar number from Mumbai to Taiwan was intercepted at Customs with 5 fake passports, 3 credit cards, and 140 grams of MDMA narcotics. An FIR under NDPS and Money Laundering has been registered against you. You are now under Digital Arrest. Do not disconnect this call or inform any family member—this is a confidential national security investigation under Section 91 CrPC. Switch to Skype video immediately, lock your room door, and keep your camera on while our CBI officer verifies your bank accounts with RBI. If you hang up or tell anyone, local police will reach your house in 20 minutes with a non-bailable arrest warrant."`,
  },
  {
    id: 'fake-rbi-freeze',
    shortLabel: 'Fake Bank / RBI Freeze Notice',
    category: 'WhatsApp Threat',
    transcript: `[URGENT RBI COMPLIANCE NOTICE — CASE ID: RBI/MUM/2026/88412]
From: Officer A. Deshmukh, Financial Intelligence Unit (Badge #IND-FIN-4092)

Your linked Savings Account & UPI ID have been flagged for suspicious PMLA money-laundering transfers. Under RBI Directive 2026-F, all your accounts and fixed deposits will be permanently frozen within 45 minutes and an arrest warrant issued at your registered address unless you complete mandatory remote verification. Do not visit your bank branch as your PAN is locked. Reply on WhatsApp immediately and transfer a refundable RBI Verification Hold of Rs. 42,500 to the designated Treasury Escrow UPI ID to clear your PAN status.`,
  },
  {
    id: 'cloned-relative-voice',
    shortLabel: 'Cloned Relative Emergency Voice',
    category: 'AI Voice Clone',
    transcript: `Caller (sounds exactly like cousin Rohan, crying frantically): "Bhaiya please help me right now, I met with a bad car accident near Outer Ring Road and the other driver got hurt. Police have taken my phone and put me in the back of the jeep. The officer here is saying if I don't pay Rs. 65,000 hospital compromise right now in 10 minutes, they will file an FIR and put me in lockup tonight. Please don't call Chacha or Mummy-Papa, they will get a heart attack and the police said if anyone else comes here the deal is off. Please send it right now to this medical helper's UPI, my battery is at 2%!"`,
  },
  {
    id: 'genuine-notification',
    shortLabel: 'Genuine Bank / Courier Alert',
    category: 'Safe Baseline',
    transcript: `HDFC Bank Alert: INR 2,450.00 spent on HDFC Bank Debit Card ending 4821 at Apollo Pharmacy on 04-12-2026 18:14 IST. Available balance: INR 48,190.50. If you did not authorize this transaction, call 1800-1600 immediately or block your card via the official HDFC MobileBanking app. HDFC Bank never asks for your OTP, PIN, CVV, or remote screen-sharing apps.

BlueDart Update: Your shipment AWB 77492018412 is out for delivery today. Share delivery OTP 4912 only with the courier executive at your doorstep after inspecting the package.`,
  },
];
