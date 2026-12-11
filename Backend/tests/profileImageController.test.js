import test from "node:test";
import assert from "node:assert/strict";
import { Writable } from "node:stream";
import cloudinary from "../src/configs/cloudinary.js";
import {
  updateCurrentUserProfileImage,
} from "../src/controllers/users/userController.js";
import {
  updateOperatorProfileImage,
} from "../src/controllers/operators/operatorsControllers.js";
import Operator from "../src/models/users/operatorsModel.js";
import User from "../src/models/users/usersModel.js";
import { getCloudinaryImagePublicId } from "../src/services/cloudinaryService.js";

function response() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

async function withStubs(stubs, callback) {
  const originals = stubs.map(([target, key]) => [target, key, target[key]]);
  try {
    for (const [target, key, implementation] of stubs) target[key] = implementation;
    await callback();
  } finally {
    for (const [target, key, original] of originals) target[key] = original;
  }
}

function cloudinaryUploadStub(image) {
  return (options, callback) => {
    assert.equal(options.resource_type, "image");
    return new Writable({
      write(_chunk, _encoding, done) {
        done();
      },
      final(done) {
        callback(null, image);
        done();
      },
    });
  };
}

function account(fields, save = async () => {}) {
  return {
    _id: "account-id",
    email: "traveler@example.test",
    password: "private",
    profileImage: "",
    profilePhoto: "",
    profileImagePublicId: "",
    status: "approved",
    ...fields,
    save,
    toObject() {
      return {
        _id: this._id,
        email: this.email,
        password: this.password,
        profileImage: this.profileImage,
        profilePhoto: this.profilePhoto,
        profileImagePublicId: this.profileImagePublicId,
        status: this.status,
      };
    },
  };
}

function accountQuery(document) {
  return {
    select() {
      return Promise.resolve(document);
    },
  };
}

test("legacy Cloudinary profile URLs resolve to an asset ID for cleanup", () => {
  const originalConfig = cloudinary.config();
  cloudinary.config({ ...originalConfig, cloud_name: "demo" });

  try {
    assert.equal(
      getCloudinaryImagePublicId(
        "https://res.cloudinary.com/demo/image/upload/c_fill,w_200/v1712345678/profiles/avatar.webp"
      ),
      "profiles/avatar"
    );
    assert.equal(
      getCloudinaryImagePublicId("https://images.example.test/avatar.png"),
      null
    );
  } finally {
    cloudinary.config(originalConfig);
  }
});

test("user profile image replacement saves URL and public ID without exposing the ID", async () => {
  const user = account({
    profileImage: "https://res.cloudinary.com/demo/image/upload/v1/old.jpg",
    profileImagePublicId: "old-profile",
  });
  const deletedIds = [];
  await withStubs(
    [
      [User, "findById", () => accountQuery(user)],
      [cloudinary.uploader, "upload_stream", cloudinaryUploadStub({
        secure_url: "https://res.cloudinary.com/demo/image/upload/v2/new.jpg",
        public_id: "new-profile",
        resource_type: "image",
      })],
      [cloudinary.uploader, "destroy", async (publicId) => {
        deletedIds.push(publicId);
        return { result: "ok" };
      }],
    ],
    async () => {
      const res = response();
      await updateCurrentUserProfileImage(
        {
          user: { userId: "account-id", role: "user" },
          file: { buffer: Buffer.from("image") },
        },
        res,
        (error) => { throw error; }
      );

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.data.profileImage, "https://res.cloudinary.com/demo/image/upload/v2/new.jpg");
      assert.equal("profileImagePublicId" in res.body.data, false);
      assert.deepEqual(deletedIds, ["old-profile"]);
    }
  );
});

test("failed user profile image save removes the newly uploaded asset", async () => {
  const saveError = new Error("database write failed");
  const user = account({}, async () => { throw saveError; });
  const deletedIds = [];
  let receivedError;

  await withStubs(
    [
      [User, "findById", () => accountQuery(user)],
      [cloudinary.uploader, "upload_stream", cloudinaryUploadStub({
        secure_url: "https://res.cloudinary.com/demo/image/upload/v2/new.jpg",
        public_id: "new-profile",
        resource_type: "image",
      })],
      [cloudinary.uploader, "destroy", async (publicId) => {
        deletedIds.push(publicId);
        return { result: "ok" };
      }],
    ],
    async () => {
      await updateCurrentUserProfileImage(
        {
          user: { userId: "account-id", role: "user" },
          file: { buffer: Buffer.from("image") },
        },
        response(),
        (error) => { receivedError = error; }
      );
    }
  );

  assert.equal(receivedError, saveError);
  assert.deepEqual(deletedIds, ["new-profile"]);
});

test("operator profile image replacement uses the authenticated operator record", async () => {
  const operator = account({ profileImagePublicId: "old-operator-profile" });
  const deletedIds = [];
  await withStubs(
    [
      [Operator, "findById", () => accountQuery(operator)],
      [cloudinary.uploader, "upload_stream", cloudinaryUploadStub({
        secure_url: "https://res.cloudinary.com/demo/image/upload/v2/operator.jpg",
        public_id: "new-operator-profile",
        resource_type: "image",
      })],
      [cloudinary.uploader, "destroy", async (publicId) => {
        deletedIds.push(publicId);
        return { result: "ok" };
      }],
    ],
    async () => {
      const res = response();
      await updateOperatorProfileImage(
        {
          user: { userId: "account-id", role: "operator" },
          file: { buffer: Buffer.from("image") },
        },
        res,
        (error) => { throw error; }
      );

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.data.profileImage, "https://res.cloudinary.com/demo/image/upload/v2/operator.jpg");
      assert.equal("profileImagePublicId" in res.body.data, false);
      assert.deepEqual(deletedIds, ["old-operator-profile"]);
    }
  );
});

test("user profile image endpoint rejects operator sessions", async () => {
  let uploaded = false;
  let receivedError;
  await withStubs(
    [[cloudinary.uploader, "upload_stream", (...args) => {
      uploaded = true;
      return cloudinaryUploadStub({
        secure_url: "https://res.cloudinary.com/demo/image/upload/v2/invalid.jpg",
        public_id: "invalid-profile",
        resource_type: "image",
      })(...args);
    }]],
    async () => {
      await updateCurrentUserProfileImage(
        {
          user: { userId: "account-id", role: "operator" },
          file: { buffer: Buffer.from("image") },
        },
        response(),
        (error) => { receivedError = error; }
      );
    }
  );

  assert.equal(receivedError.status, 403);
  assert.equal(uploaded, false);
});
