const http = require("http");
const https = require("https");

// Pendo server-side Track API configuration
const PENDO_DATA_HOST = "data.pendo.io";
const PENDO_INTEGRATION_KEY = "cbbdd97e-02e4-41ed-9097-02b5b3f1dda6";

/**
 * Sends a track event to Pendo's server-side Track API.
 */
function pendoTrack(eventName, visitorId, accountId, properties, context) {
  const payload = JSON.stringify({
    type: "track",
    event: eventName,
    visitorId: visitorId || "system",
    accountId: accountId || "system",
    timestamp: Date.now(),
    properties: properties || {},
    context: context || {},
  });

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: PENDO_DATA_HOST,
        path: "/data/track",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-pendo-integration-key": PENDO_INTEGRATION_KEY,
          "Content-Length": Buffer.byteLength(payload),
        },
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => resolve({ status: res.statusCode, body }));
      }
    );
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

/**
 * Extracts common visitor context from a webhook payload.
 */
function extractContext(data) {
  const ctx = {};
  if (data.visitor?.device?.browser) ctx.userAgent = data.visitor.device.browser;
  if (data.page?.path) ctx.url = data.page.path;
  if (data.page?.title) ctx.title = data.page.title;
  return ctx;
}

// ── Event handlers ──────────────────────────────────────────────────────────────

function handleConversationCreated(data) {
  return pendoTrack(
    "conversation_created",
    data.visitor?.id || "system",
    data.account_id || "system",
    {
      conversation_id: data.conversation?.id,
      channel: data.conversation?.channel,
      department_id: data.department?.id,
      department_name: data.department?.name,
      visitor_country: data.visitor?.location?.country,
      visitor_city: data.visitor?.location?.city,
      visitor_device_type: data.visitor?.device?.type,
      visitor_browser: data.visitor?.device?.browser,
      page_title: data.page?.title,
      page_path: data.page?.path,
      page_referrer: data.page?.referrer,
      utm_source: data.visitor?.custom?.utm_source,
      utm_medium: data.visitor?.custom?.utm_medium,
      utm_campaign: data.visitor?.custom?.utm_campaign,
      subject: data.conversation?.subject,
      language: data.conversation?.language,
    },
    extractContext(data)
  );
}

function handleConversationResolved(data) {
  const durationSeconds =
    data.conversation?.started_at && data.conversation?.last_activity_at
      ? Math.round(
          (new Date(data.conversation.last_activity_at) -
            new Date(data.conversation.started_at)) /
            1000
        )
      : undefined;

  return pendoTrack(
    "conversation_resolved",
    data.visitor?.id || "system",
    data.account_id || "system",
    {
      conversation_id: data.conversation?.id,
      channel: data.conversation?.channel,
      department_id: data.department?.id,
      operator_id: data.operator?.id,
      operator_name: data.operator?.name,
      resolution_status: data.conversation?.status,
      duration_seconds: durationSeconds,
      visitor_id: data.visitor?.id,
      subject: data.conversation?.subject,
    },
    extractContext(data)
  );
}

function handleConversationTransferred(data) {
  return pendoTrack(
    "conversation_transferred",
    data.visitor?.id || "system",
    data.account_id || "system",
    {
      conversation_id: data.conversation?.id,
      from_operator_id: data.transfer?.from_operator?.id,
      to_operator_id: data.transfer?.to_operator?.id,
      from_department_id: data.transfer?.from_department?.id,
      to_department_id: data.transfer?.to_department?.id,
      transfer_reason: data.transfer?.reason,
      channel: data.conversation?.channel,
    },
    extractContext(data)
  );
}

function handleVisitorIdentified(data) {
  return pendoTrack(
    "visitor_identified",
    data.visitor?.id || "system",
    data.account_id || "system",
    {
      identification_method: data.identification_method || "chat",
      has_email: Boolean(data.visitor?.email),
      has_phone: Boolean(data.visitor?.phone),
      visitor_country: data.visitor?.location?.country,
      visitor_region: data.visitor?.location?.region,
      visitor_city: data.visitor?.location?.city,
      device_type: data.visitor?.device?.type,
      os: data.visitor?.device?.os,
      browser: data.visitor?.device?.browser,
      utm_source: data.visitor?.custom?.utm_source,
      utm_medium: data.visitor?.custom?.utm_medium,
      utm_campaign: data.visitor?.custom?.utm_campaign,
    },
    extractContext(data)
  );
}

function handleVisitorSessionTracked(data) {
  return pendoTrack(
    "visitor_session_tracked",
    data.visitor?.id || "system",
    data.account_id || "system",
    {
      first_seen_at: data.visitor?.first_seen_at,
      device_type: data.visitor?.device?.type,
      os: data.visitor?.device?.os,
      browser: data.visitor?.device?.browser,
      country: data.visitor?.location?.country,
      region: data.visitor?.location?.region,
      city: data.visitor?.location?.city,
      timezone: data.visitor?.timezone,
      utm_source: data.visitor?.custom?.utm_source,
      utm_medium: data.visitor?.custom?.utm_medium,
      utm_campaign: data.visitor?.custom?.utm_campaign,
    },
    extractContext(data)
  );
}

function handleOperatorAssigned(data) {
  return pendoTrack(
    "operator_assigned_to_conversation",
    data.visitor?.id || "system",
    data.account_id || "system",
    {
      operator_id: data.operator?.id,
      operator_name: data.operator?.name,
      conversation_id: data.conversation?.id,
      department_id: data.department?.id,
      assignment_method: data.assignment_method || "auto",
      channel: data.conversation?.channel,
    },
    extractContext(data)
  );
}

function handleDepartmentRouting(data) {
  return pendoTrack(
    "department_routing_completed",
    data.visitor?.id || "system",
    data.account_id || "system",
    {
      department_id: data.department?.id,
      department_name: data.department?.name,
      conversation_id: data.conversation?.id,
      channel: data.conversation?.channel,
      routing_method: data.routing_method || "auto",
      visitor_country: data.visitor?.location?.country,
      visitor_language: data.conversation?.language,
      page_path: data.page?.path,
    },
    extractContext(data)
  );
}

function handlePageContextCaptured(data) {
  return pendoTrack(
    "page_context_captured",
    data.visitor?.id || "system",
    data.account_id || "system",
    {
      page_title: data.page?.title,
      page_path: data.page?.path,
      page_referrer: data.page?.referrer,
      conversation_id: data.conversation?.id,
      visitor_country: data.visitor?.location?.country,
      utm_source: data.visitor?.custom?.utm_source,
      utm_campaign: data.visitor?.custom?.utm_campaign,
    },
    extractContext(data)
  );
}

// ── Event routing map ───────────────────────────────────────────────────────────

const EVENT_HANDLERS = {
  "conversation.created": handleConversationCreated,
  "conversation.resolved": handleConversationResolved,
  "conversation.closed": handleConversationResolved,
  "conversation.transferred": handleConversationTransferred,
  "visitor.identified": handleVisitorIdentified,
  "visitor.session": handleVisitorSessionTracked,
  "operator.assigned": handleOperatorAssigned,
  "department.routed": handleDepartmentRouting,
  "page.context": handlePageContextCaptured,
};

/**
 * Main webhook handler — processes incoming Zoho SalesIQ webhook events
 * and forwards them as Pendo Track Events.
 */
async function handleWebhook(req, res) {
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", async () => {
    let data;
    try {
      data = JSON.parse(body);
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid JSON" }));
      return;
    }

    const eventType = data.event;
    const startTime = Date.now();

    // Track that a webhook event was received (event 8)
    try {
      await pendoTrack(
        "webhook_event_received",
        data.visitor?.id || "system",
        data.account_id || "system",
        {
          event_type: eventType,
          event_id: data.event_id,
          account_id: data.account_id,
          processing_status: "received",
          payload_size: Buffer.byteLength(body),
        }
      );
    } catch (err) {
      console.error("Failed to track webhook_event_received:", err.message);
    }

    // Route to the specific event handler
    const handler = EVENT_HANDLERS[eventType];
    if (handler) {
      try {
        await handler(data);

        // Also fire composite events based on the webhook type
        if (eventType === "conversation.created") {
          // Fire page_context_captured alongside conversation creation
          if (data.page?.path) {
            await handlePageContextCaptured(data);
          }
          // Fire department_routing_completed if department is present
          if (data.department?.id) {
            await handleDepartmentRouting(data);
          }
          // Fire operator_assigned if operator is present
          if (data.operator?.id) {
            await handleOperatorAssigned(data);
          }
          // Fire visitor_identified if visitor has contact info
          if (data.visitor?.email || data.visitor?.phone) {
            await handleVisitorIdentified(data);
          }
          // Fire visitor_session_tracked if UTM data is present
          if (data.visitor?.custom?.utm_source) {
            await handleVisitorSessionTracked(data);
          }
        }

        const processingDuration = Date.now() - startTime;
        await pendoTrack(
          "webhook_event_received",
          data.visitor?.id || "system",
          data.account_id || "system",
          {
            event_type: eventType,
            event_id: data.event_id,
            account_id: data.account_id,
            processing_status: "success",
            processing_duration_ms: processingDuration,
          }
        );

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ status: "ok", event: eventType }));
      } catch (err) {
        console.error(`Error processing ${eventType}:`, err.message);

        // Track webhook failure (event 9)
        try {
          await pendoTrack(
            "webhook_event_failed",
            data.visitor?.id || "system",
            data.account_id || "system",
            {
              event_type: eventType,
              event_id: data.event_id,
              account_id: data.account_id,
              error_type: err.name || "UnknownError",
              error_message: (err.message || "").substring(0, 100),
              retry_count: 0,
            }
          );
        } catch (trackErr) {
          console.error("Failed to track webhook_event_failed:", trackErr.message);
        }

        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ status: "error", message: err.message }));
      }
    } else {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", event: eventType, note: "unhandled event type" }));
    }
  });
}

// ── HTTP Server ─────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/webhook/zoho-salesiq") {
    handleWebhook(req, res);
  } else {
    res.writeHead(404);
    res.end("Not found");
  }
});

server.listen(PORT, () => {
  console.log(`Zoho SalesIQ webhook handler listening on port ${PORT}`);
});

module.exports = { pendoTrack, handleWebhook, EVENT_HANDLERS };
