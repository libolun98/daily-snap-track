import { serve } from "std/http/server.ts";
import { Resend } from "resend";
import { Webhook } from "svix";

import { corsHeaders } from "../_shared/cors.ts";
import { getSupabaseAdmin } from "../_shared/supabaseAdmin.ts";

type ResendWebhookHeaders = {
  "svix-id": string;
  "svix-timestamp": string;
  "svix-signature": string;};

type EmailAttachment = {
  filename: string;
  content_type: string;
  download_url: string;
};

type EmailReceivedPayload = {
  type: "email.received";
  data: {
    email_id: string;
    subject: string;
    from: string;
  };
};

type ResendWebhookPayload = EmailReceivedPayload;

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const RESEND_WEBHOOK_SECRET = Deno.env.get("RESEND_WEBHOOK_SECRET");

if (!RESEND_API_KEY || !RESEND_WEBHOOK_SECRET) {
  throw new Error("Missing required environment variables");
}

const resend = new Resend(RESEND_API_KEY);
const webhook = new Webhook(RESEND_WEBHOOK_SECRET);


function extractSvixHeaders(req: Request): ResendWebhookHeaders | null {
  const svixId = req.headers.get("svix-id");
  const svixTimestamp = req.headers.get("svix-timestamp");
  const svixSignature = req.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return null;
  }

  return {
    "svix-id": svixId,
    "svix-timestamp": svixTimestamp,
    "svix-signature": svixSignature,
  };
}

function verifyWebhook(
  body: string,
  headers: ResendWebhookHeaders
): ResendWebhookPayload {
  return webhook.verify(body, headers) as ResendWebhookPayload;
}

async function fetchImageAttachments(
  emailId: string
): Promise<string[]> {
  const { data, error } =
    await resend.emails.receiving.attachments.list({ emailId });

  if (error) {
    throw new Error(error.message);
  }

  const imageDataUrls: string[] = [];

  for (const attachment of (data?.data ?? []) as EmailAttachment[]) {
    if (attachment.content_type !== "image/png" && attachment.content_type !== "image/jpeg") {
      continue;
    }

    const response = await fetch(attachment.download_url);
    if (!response.ok) continue;

    const buffer = await response.arrayBuffer();
    const base64 = btoa(
      String.fromCharCode(...new Uint8Array(buffer))
    );

    imageDataUrls.push(
      `data:${attachment.content_type};base64,${base64}`
    );
  }

  return imageDataUrls;
}

export async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", {
    status: 405,
    headers: corsHeaders,
    });
  }

  try {
    const svixHeaders = extractSvixHeaders(req);
    if (!svixHeaders) {
      return new Response("Unauthorized", {
      status: 401,
      headers: corsHeaders,
      });
    }

    const rawBody = await req.text();
    const payload = verifyWebhook(rawBody, svixHeaders);

    if (payload.type !== "email.received") {
      return new Response("Ignored", {
        status: 200,
        headers: corsHeaders,
      });
    }

    const { email_id, subject = "No subject" } = payload.data;

    console.log(`Email received with subject: ${subject}`);

    const imageDataUrls = await fetchImageAttachments(email_id);

    const today = new Date().toISOString().split("T")[0];

    const { data, error } = await getSupabaseAdmin()
      .from("journal_entries")
      .insert({
        date: today,
        content: subject,
        photos: imageDataUrls.length ? imageDataUrls : null,
      })
      .select()
      .single();

    if (error) {
    throw error;
    }

    return new Response(
      JSON.stringify({
        success: true,
        entry_id: data.id,
        images: imageDataUrls.length,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Webhook error:", error);

    return new Response(
      JSON.stringify({ error: "Internal server error" }),{
        status: 500,
        headers: {...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
};

serve(handler);
