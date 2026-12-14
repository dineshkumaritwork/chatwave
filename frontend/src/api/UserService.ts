import { UserRegistrationData } from "../components/UserContext";
import { API_BASE } from "../config";

const API = API_BASE;

// Create initial user account (called from ContactScreen)
export const createInitialUser = async (userData: {
  firstName: string;
  lastName: string;
  countryCode: string;
  contactNo: string;
}) => {
  let formData = new FormData();
  formData.append("firstName", userData.firstName);
  formData.append("lastName", userData.lastName);
  formData.append("countryCode", userData.countryCode);
  formData.append("contactNo", userData.contactNo);

  const response = await fetch(API + "/UserController", {
    method: "POST",
    body: formData,
  });

  if (response.ok) {
    return await response.json();
  } else {
    throw new Error("Failed to create user account");
  }
};

// Upload profile image after OTP verification (called from AvatarScreen)
export const uploadInitialProfileImage = async (userId: string, imageUri: string) => {
  let formData = new FormData();
  formData.append("action", "uploadProfile");
  formData.append("userId", userId);
  formData.append("profileImage", {
    uri: imageUri,
    name: "profile.png",
    type: "image/png",
  } as any);

  const response = await fetch(API + "/UserController", {
    method: "POST",
    body: formData,
  });

  if (response.ok) {
    return await response.json();
  } else {
    const errorText = await response.text();
    console.error("Upload error:", errorText);
    throw new Error("Profile image upload failed");
  }
};

// Update profile image (called from ProfileScreen)
export const uploadProfileImage = async (userId: string, imageUri: string) => {
  let formData = new FormData();
  formData.append("userId", userId);
  formData.append("profileImage", {
    uri: imageUri,
    name: "profile.png",
    type: "image/png",
  } as any);

  const response = await fetch(API + "/ProfileController", {
    method: "POST",
    body: formData,
  });

  if (response.ok) {
    return await response.json();
  } else {
    const errorText = await response.text();
    console.error("Upload error:", errorText);
    throw new Error("Profile image upload failed");
  }
};

export const deleteAccount = async (userId: string) => {
  const formData = new FormData();
  formData.append("userId", userId);

  const response = await fetch(API + "/DeleteAccountController", {
    method: "POST",
    body: formData,
  });

  if (response.ok) {
    return await response.json();
  }
  throw new Error("Failed to delete account");
};