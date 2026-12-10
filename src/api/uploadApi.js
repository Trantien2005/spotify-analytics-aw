
import { fetchAuthSession } from "aws-amplify/auth";

const API_URL = (
  import.meta.env.VITE_API_URL || ""
).replace(/\/$/, "");

const ALLOWED_DATASETS = {
  artists: "artists.csv",
  track: "track.csv",
  albums: "albums.csv",
};

export async function uploadSpotifyCsv(file, dataset) {
  if (!API_URL) {
    throw new Error("Chưa cấu hình VITE_API_URL.");
  }

  if (!file) {
    throw new Error("Vui lòng chọn file CSV.");
  }

  if (!ALLOWED_DATASETS[dataset]) {
    throw new Error("Dataset không hợp lệ.");
  }

  if (file.name !== ALLOWED_DATASETS[dataset]) {
    throw new Error(
      `Dataset ${dataset} yêu cầu file ${ALLOWED_DATASETS[dataset]}.`
    );
  }

  // Lấy Access Token từ Cognito.
  const session = await fetchAuthSession();
  const token = session.tokens?.accessToken?.toString();

  if (!token) {
    throw new Error("Phiên đăng nhập đã hết hạn.");
  }

  // Gọi API Gateway để lấy Presigned URL.
  const apiResponse = await fetch(
    `${API_URL}/uploads/presign`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        dataset,
        filename: file.name,
      }),
    }
  );

  if (!apiResponse.ok) {
    if (apiResponse.status === 401) {
      throw new Error("JWT không hợp lệ hoặc đã hết hạn.");
    }

    if (apiResponse.status === 403) {
      throw new Error("Chỉ Admin mới có quyền upload.");
    }

    throw new Error(
      `API Gateway trả lỗi HTTP ${apiResponse.status}.`
    );
  }

  const data = await apiResponse.json();

  if (!data.uploadUrl) {
    throw new Error("Lambda không trả về Presigned URL.");
  }

  // Upload trực tiếp từ React đến Amazon S3.
  const s3Response = await fetch(data.uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": data.contentType || "text/csv",
    },
    body: file,
  });

  if (!s3Response.ok) {
    throw new Error(
      `S3 upload thất bại: HTTP ${s3Response.status}.`
    );
  }

  return {
    dataset,
    filename: file.name,
    key: data.key,
    uploadId: data.uploadId,
    status: "UPLOADED",
  };
}
