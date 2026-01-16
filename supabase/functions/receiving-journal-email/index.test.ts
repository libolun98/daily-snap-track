import { assertEquals, assertExists } from "std/testing/asserts.ts";

// Test data
const testEmailId = "1234567890";
const testEmailSubject = "Test Journal Entry";
const testCurrentDate = "2026-01-15";

const testImageBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const testImageDataUrl = `data:image/png;base64,${testImageBase64}`;

const testEmailAttachments = [
  {
    filename: "test1.png",
    content_type: "image/png",
    download_url: "https://example.com/photo1.png",
  },
  {
    filename: "test2.jpeg",
    content_type: "image/jpeg",
    download_url: "https://example.com/photo2.jpeg",
  }
];

const testWebhookPayload = {
  type: "email.received",
  data: {
    email_id: testEmailId,
    subject: testEmailSubject,
    from: "test@dailyjournalsnap.app",
  },
};

const testJournalEntry = {
  id: "test-entry-id-123",
  date: testCurrentDate,
  content: testEmailSubject,
  photos: [testImageDataUrl],
  social_links: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};


async function testHandler(
  req: Request,
  dependencies: {
    verifyWebhook: (body: string, headers: any) => any;
    fetchEmailAttachments: (emailId: string) => Promise<string[]>;
    insertJournalEntry: (entry: any) => Promise<{ data: any; error: any }>;
  }
): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { "Access-Control-Allow-Origin": "*" } });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const svixId = req.headers.get("svix-id");
    const svixTimestamp = req.headers.get("svix-timestamp");
    const svixSignature = req.headers.get("svix-signature");

    if (!svixId || !svixTimestamp || !svixSignature) {
      return new Response("Unauthorized", { status: 401 });
    }

    const rawBody = await req.text();
    const headers = {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    };

    const payload = dependencies.verifyWebhook(rawBody, headers);

    if (payload.type !== "email.received") {
      return new Response("Ignored", { status: 200 });
    }

    const { email_id, subject = "No subject" } = payload.data;
    const imageDataUrls = await dependencies.fetchEmailAttachments(email_id);
    const today = new Date().toISOString().split("T")[0];

    const { data, error } = await dependencies.insertJournalEntry({
      date: today,
      content: subject,
      photos: imageDataUrls.length ? imageDataUrls : null,
    });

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
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

Deno.test("testHandler", async () => {
  const testRequestBody = JSON.stringify(testWebhookPayload);
  const testRequest = new Request("https://example.com/webhook", {
    method: "POST",
    headers: {
      "svix-id": "msg_123",
      "svix-timestamp": Date.now().toString(),
      "svix-signature": "whsec_signature123",
    },
    body: testRequestBody,
  });

  const testVerifyWebhook = () => testWebhookPayload;
  
  const testFetchAttachments = async (emailId: string): Promise<string[]> => {
    assertEquals(emailId, testEmailId, "Should use correct email ID");
    return testEmailAttachments
      .filter(att => att.content_type === "image/png" || att.content_type === "image/jpeg")
      .map(att => testImageDataUrl);
  };

  const testJournalInsertEntry = async (entry: any) => {
    assertEquals(entry.content, testEmailSubject, "Should use email subject as content");
    assertExists(entry.date, "Should include date");
    assertEquals(entry.date.match(/^\d{4}-\d{2}-\d{2}$/) !== null, true, "Should use ISO date format");
    assertExists(entry.photos, "Should include photos array");
    assertEquals(entry.photos.length, 2, "Should include 2 image attachments");
    
    return {
      data: testJournalEntry,
      error: null,
    };
  };

  const response = await testHandler(testRequest, {
    verifyWebhook: testVerifyWebhook,
    fetchEmailAttachments: testFetchAttachments,
    insertJournalEntry: testJournalInsertEntry,
  });

  assertEquals(response.status, 200, "Should return 200 on success");
  
  const responseData = await response.json();
  assertEquals(responseData.success, true, "Should indicate success");
  assertEquals(responseData.entry_id, testJournalEntry.id, "Should return entry ID");
  assertEquals(responseData.images, 2, "Should report 2 images");
});