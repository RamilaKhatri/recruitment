const RESUME_URL_KEY = "candidateResumeUrl";

export const getSavedResumeUrl = () => {
  try {
    return localStorage.getItem(RESUME_URL_KEY) || "";
  } catch {
    return "";
  }
};

export const saveResumeUrl = (url) => {
  if (!url) return;

  try {
    localStorage.setItem(RESUME_URL_KEY, url);
  } catch {
    return;
  }
};

export const getResumeFileName = (url) => {
  if (!url) return "";

  try {
    const pathname = new URL(url).pathname;
    const fileName = decodeURIComponent(pathname.split("/").pop() || "");
    return fileName || url;
  } catch {
    return url;
  }
};
