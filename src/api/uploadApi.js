
import { fetchAuthSession } from "aws-amplify/auth";

// =======================================
// 1. AWS API GATEWAY CONFIGURATION
// =======================================

const API_URL = (
  import.meta.env.VITE_API_URL || ""
)
  .trim()
  .replace(/\/+$/, "");

// Dataset configuration
const FILENAMES = {
  artists: "artists.csv",
  track: "track.csv",
  albums: "albums.csv",
};

// UUID validation
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


// =======================================
// 2. UPLOAD SPOTIFY CSV
// =======================================

export async function uploadSpotifyCsv(
  file,
  dataset,
  batchId
) {
  // -------------------------------------
  // STEP 1: DEBUG INPUT
  // -------------------------------------

  console.log("UPLOAD DEBUG:", {
    dataset,
    filename: file?.name,
    batchId,
    batchIdType: typeof batchId,
    batchIdLength:
      typeof batchId === "string"
        ? batchId.length
        : null,
  });

  // -------------------------------------
  // STEP 2: VALIDATE API URL
  // -------------------------------------

  if (!API_URL) {
    throw new Error(
      "Thiếu VITE_API_URL trong cấu hình React."
    );
  }

  // -------------------------------------
  // STEP 3: VALIDATE FILE
  // -------------------------------------

  if (!file) {
    throw new Error(
      "Bạn chưa chọn file CSV."
    );
  }

  if (
    !Object.prototype.hasOwnProperty.call(
      FILENAMES,
      dataset
    )
  ) {
    throw new Error(
      "Dataset không hợp lệ."
    );
  }

  const expectedFilename = FILENAMES[dataset];

  if (file.name !== expectedFilename) {
    throw new Error(
      `Cần chọn đúng file ${expectedFilename}.`
    );
  }

  // -------------------------------------
  // STEP 4: VALIDATE BATCH ID
  // -------------------------------------

  if (
    typeof batchId !== "string" ||
    !UUID_REGEX.test(batchId)
  ) {
    console.error(
      "INVALID BATCH ID:",
      batchId
    );

    throw new Error(
      "batchId không hợp lệ."
    );
  }

  // -------------------------------------
  // STEP 5: GET COGNITO ACCESS TOKEN
  // -------------------------------------

  let accessToken;

  try {
    const session = await fetchAuthSession();

    accessToken =
      session.tokens?.accessToken?.toString();

  } catch (error) {
    console.error(
      "COGNITO SESSION ERROR:",
      error
    );

    throw new Error(
      "Không lấy được phiên đăng nhập Cognito."
    );
  }

  if (!accessToken) {
    throw new Error(
      "Phiên đăng nhập hết hạn. Hãy đăng nhập lại."
    );
  }

  // -------------------------------------
  // STEP 6: REQUEST PRESIGNED URL
  // -------------------------------------

  const requestBody = {
    dataset,
    filename: file.name,
    batchId,
  };

  // Do not print JWT or presigned URL
  console.log("PRESIGN REQUEST:", requestBody);

  let presignResponse;

  try {
    presignResponse = await fetch(
      `${API_URL}/uploads/presign`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      }
    );

  } catch (error) {
    console.error(
      "API NETWORK ERROR:",
      error
    );

    throw new Error(
      "Không kết nối được API Gateway. Kiểm tra mạng và VITE_API_URL."
    );
  }

  // -------------------------------------
  // STEP 7: READ LAMBDA RESPONSE
  // -------------------------------------

  let result = {};

  try {
    result = await presignResponse.json();
  } catch {
    throw new Error(
      `API Gateway trả dữ liệu không hợp lệ (HTTP ${presignResponse.status}).`
    );
  }

  if (!presignResponse.ok) {
    console.error("PRESIGN ERROR:", {
      status: presignResponse.status,
      message: result.message,
    });

    if (presignResponse.status === 401) {
      throw new Error(
        "JWT không hợp lệ hoặc đã hết hạn (401)."
      );
    }

    if (presignResponse.status === 403) {
      throw new Error(
        "Chỉ Admin được upload dataset (403)."
      );
    }

    throw new Error(
      result.message ||
      `Không lấy được Presigned URL (HTTP ${presignResponse.status}).`
    );
  }

  // -------------------------------------
  // STEP 8: VERIFY PRESIGNED RESPONSE
  // -------------------------------------

  if (
    !result.uploadUrl ||
    result.method !== "PUT"
  ) {
    throw new Error(
      "Lambda trả Presigned URL không hợp lệ."
    );
  }

  const expectedKey =
    `raw/${batchId}/${file.name}`;

  if (
    result.batchId !== batchId ||
    result.key !== expectedKey
  ) {
    console.error("BATCH RESPONSE MISMATCH:", {
      expectedBatchId: batchId,
      actualBatchId: result.batchId,
      expectedKey,
      actualKey: result.key,
    });

    throw new Error(
      "Batch ID hoặc S3 key trả về không khớp."
    );
  }

  console.log("PRESIGN SUCCESS:", {
    dataset,
    batchId,
    key: result.key,
  });

  // -------------------------------------
  // STEP 9: UPLOAD FILE DIRECTLY TO S3
  // -------------------------------------

  let s3Response;

  try {
    s3Response = await fetch(result.uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type":
          result.contentType || "text/csv",
      },
      body: file,
    });

  } catch (error) {
    console.error(
      "S3 NETWORK ERROR:",
      error
    );

    throw new Error(
      `Không upload được ${file.name} lên S3. Kiểm tra kết nối và S3 CORS.`
    );
  }

  if (!s3Response.ok) {
    throw new Error(
      `S3 từ chối upload ${file.name} (HTTP ${s3Response.status}).`
    );
  }

  // -------------------------------------
  // STEP 10: SUCCESS
  // -------------------------------------

  console.log("S3 UPLOAD SUCCESS:", {
    dataset,
    filename: file.name,
    batchId,
    key: result.key,
    status: s3Response.status,
  });

  return {
    success: true,
    dataset,
    filename: file.name,
    batchId,
    key: result.key,
    uploadId: result.uploadId,
  };
}
