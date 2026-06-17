import { google } from "googleapis";
import { UploadRow, VideoKind } from "@/types";

/**
 * Infer a video's kind from its Upload Key. Keys carry a recognisable token, e.g.
 * "fixture-1539002-recap", "fixture-1489383-preview", "stats-1489381",
 * "rating-1489382"; older rows have no key, so default to "unknown". Match is
 * case-insensitive.
 */
function inferKind(uploadKey: string): VideoKind {
  const key = uploadKey.toLowerCase();
  if (key.includes("recap")) return "recap";
  if (key.includes("preview")) return "preview";
  if (key.includes("stats")) return "stats";
  if (key.includes("rating")) return "rating";
  return "unknown";
}

/**
 * Fetch the full upload log from the Google Sheet.
 * Reads columns A:K of the "The 90th - Upload Log" tab, skipping the header row.
 */
export async function getUploadRows(): Promise<UploadRow[]> {
  const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!);

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });

  const sheets = google.sheets({ version: "v4", auth });

  // The provided spreadsheet keeps the upload log on the default "Sheet1" tab.
  // Override with GOOGLE_SHEET_TAB if the tab is ever renamed.
  const tab = process.env.GOOGLE_SHEET_TAB ?? "Sheet1";

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID!,
    range: `${tab}!A2:K`, // Skip header row
  });

  const rows = response.data.values ?? [];

  return rows
    .filter((row) => row[1]) // Must have a Video ID (column B)
    .map((row) => ({
      uploadDate: row[0] ?? "",
      videoId: row[1] ?? "",
      title: row[2] ?? "",
      path: parseInt(row[3] ?? "1", 10),
      homeTeam: row[4] ?? "",
      awayTeam: row[5] ?? "",
      venue: row[6] ?? "",
      duration: parseFloat(row[7] ?? "0"),
      uploadKey: row[8] ?? "",
      kind: inferKind(row[8] ?? ""),
      views24h: row[9] !== undefined && row[9] !== "" ? parseInt(row[9], 10) : null,
      views48h: row[10] !== undefined && row[10] !== "" ? parseInt(row[10], 10) : null,
    }));
}
