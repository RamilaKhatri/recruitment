
import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "./src/config/database.js";

const resetHRPassword = async () => {
  try {
    const email = "hr@recruitment.com";

    // Set your own new password here
    const newPassword = "HR@Recruitment2026";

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
    console.log("New password:", newPassword);

  } catch (error) {
    console.error("Password reset failed:", error);
  } finally {
    await prisma.$disconnect();
  }
};

resetHRPassword();
