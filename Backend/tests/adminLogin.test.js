import test from "node:test";
import assert from "node:assert/strict";
import User from "../src/models/users/usersModel.js";
import { loginAdmin } from "../src/controllers/admin/adminController.js";

test("admin login rejects an account without a bcrypt password hash", async () => {
  const originalFindOne = User.findOne;

  try {
    User.findOne = () => ({
      select: async () => ({
        _id: "507f1f77bcf86cd799439011",
        email: "admin@example.com",
        role: "admin",
        password: undefined,
        toObject() {
          return { _id: this._id, email: this.email, role: this.role };
        },
      }),
    });

    let loginError;
    await loginAdmin(
      { body: { email: "admin@example.com", password: "Password123" } },
      {},
      (error) => {
        loginError = error;
      }
    );

    assert.equal(loginError.status, 401);
    assert.equal(loginError.message, "Invalid email or password");
  } finally {
    User.findOne = originalFindOne;
  }
});
