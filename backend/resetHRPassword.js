
import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "./src/config/database.js";

const resetHRPassword = async () => {
  try {
    const email = process.env.HR_RESET_EMAIL || "hr@recruitment.com";
    const newPassword = process.env.HR_RESET_PASSWORD;

    if (!newPassword) {
      throw new Error("HR_RESET_PASSWORD is required.");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    const hr = await prisma.user.update({
      where: { email },
      data: {
        password: hashedPassword,
        role: "HR_ADMIN"
      }
    });

    console.log("HR account updated successfully!");
    console.log("Email:", hr.email);
    console.log("Role:", hr.role);

  } catch (error) {
    console.error("Password reset failed:", error);
  } finally {
    await prisma.$disconnect();
  }
};

resetHRPassword();
