import { Resend } from "resend";

export async function sendBookingConfirmation(
  email: string,
  name: string,
  car: string,
  date: string
) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || apiKey.includes("YOUR_KEY_HERE")) {
    console.warn("[VEYLORA Email] RESEND_API_KEY is not configured on server. Skipping email dispatch.");
    return { skipped: true };
  }

  const resend = new Resend(apiKey);

  const html = `
    <div style="background-color:#080809;color:#F5F5F7;font-family:Georgia,serif;padding:40px 24px;border:1px solid #D4AF37;">
      <div style="max-width:560px;margin:0 auto;">
        <p style="color:#D4AF37;font-size:11px;letter-spacing:3px;text-transform:uppercase;margin:0 0 8px 0;">
          VEYLORA USA · Beverly Hills Sanctuary
        </p>
        <h1 style="color:#FFFFFF;font-size:26px;margin:0 0 20px 0;">
          Private Test Drive Confirmation
        </h1>
        <p style="color:#D4D4D8;font-size:14px;line-height:1.6;">
          Good evening <strong>${name}</strong>,
        </p>
        <p style="color:#D4D4D8;font-size:14px;line-height:1.6;">
          Your $500 VIP security deposit has been verified and your private showroom appointment for the
          <strong style="color:#D4AF37;">${car}</strong> ($462,400 USD) is officially locked in.
        </p>
        <div style="background-color:#0F1012;border:1px solid #D4AF37;padding:18px;margin:24px 0;">
          <p style="margin:4px 0;font-size:13px;color:#F5F5F7;"><strong>Vehicle:</strong> ${car}</p>
          <p style="margin:4px 0;font-size:13px;color:#F5F5F7;"><strong>Scheduled Date:</strong> ${date}</p>
          <p style="margin:4px 0;font-size:13px;color:#F5F5F7;"><strong>Sanctuary Location:</strong> 445 N Canon Drive, Beverly Hills, CA 90210</p>
        </div>
        <p style="color:#A1A1AA;font-size:12px;line-height:1.5;">
          Please present your physical driver's license upon arrival at the Beverly Hills reception desk.
        </p>
      </div>
    </div>
  `;

  return resend.emails.send({
    from: "VEYLORA Beverly Hills <onboarding@resend.dev>",
    to: [email],
    subject: `VEYLORA Beverly Hills — Confirmed Test Drive: ${car}`,
    html,
  });
}
