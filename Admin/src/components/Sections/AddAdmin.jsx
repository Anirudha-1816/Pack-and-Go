import { useForm } from "react-hook-form";
import { Camera, UserPlus } from "lucide-react";
import toast from "react-hot-toast";
import { useMutation } from "@tanstack/react-query";
import adminApi from "../../api/adminApi";

// ---------- Dropdown options ----------
const roles = [ "Admin", "Operator" ];

// today's date for validation
const today = new Date().toLocaleDateString("en-CA");

// ---------- Shared Tailwind classes (green #00483a, coral #f97316) ----------
const inputClass =
  "w-full min-w-0 rounded-xl border border-[#d9e4df] bg-white px-3.5 py-3 text-[15px] text-[#00483a] " +
  "placeholder:text-slate-400 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 " +
  "aria-invalid:border-red-400 aria-invalid:focus:ring-red-500/20";

// ---------- Small helper: a label + input + error message ----------
function Field({ label, error, children }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-slate-700">{label}</span>
      {children}
      {error && <small className="text-xs text-red-600">{error.message}</small>}
    </label>
  );
}

export default function AddAdmin() {
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: { role: "Admin" },
  });

  const createAdminMutation = useMutation({
    mutationFn: (body) =>
      adminApi.post("/create-admin", body, {
        withCredentials: true,
      }),
  });
  const isSubmitting = createAdminMutation.isPending;

  const onSubmit = async (data) => {
    const toastId = toast.loading("Adding admin...");

    try {
      const permissions = {
        bookings: Boolean(data.permissions?.bookings),
        trips: Boolean(data.permissions?.trips),
        feedback: Boolean(data.permissions?.feedback),
      };

      await createAdminMutation.mutateAsync({
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        password: data.password,
        role: data.role,
        permissions,
        startDate: data.startDate,
        endDate: data.endDate,
      });

      toast.success("Admin added successfully", { id: toastId });
      reset({ role: "Admin" });
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || "Something went wrong.", { id: toastId });
    }
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl text-[#00483a]">
      {/* ---------- Page heading ---------- */}
      <header className="mb-6 flex items-center gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#00483a] text-white">
          <UserPlus className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Add admin user</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create a new admin account and choose what they can manage.
          </p>
        </div>
      </header>

      <form
        className="rounded-3xl border border-[#d9e4df] bg-white p-4 shadow-sm sm:p-8"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        <div className="grid items-start gap-8 lg:grid-cols-[320px_1fr]">
          {/* ================= LEFT SIDE: photo, role, permissions ================= */}
          <div className="flex flex-col gap-6">
            {/* Profile image */}
            <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#d9e4df] bg-[#e6f0ed] px-4 py-8 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm">
                <Camera className="h-6 w-6" />
              </span>
              <p className="text-sm text-slate-600">Profile photo (optional)</p>
            </div>

            {/* Role */}
            <Field label="Role" error={errors.role}>
              <select
                className={inputClass}
                aria-invalid={Boolean(errors.role)}
                {...register("role", { required: "Select a role" })}
              >
                <option value="">Select role</option>
                {roles.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </Field>

            {/* Permissions */}
            <div>
              <h2 className="text-base font-semibold">Permissions</h2>
              <p className="mt-0.5 text-sm text-slate-500">Choose what this admin can do.</p>
              <p className="mt-0.5 text-sm text-orange-300">This feature is now for testing purposes only.</p>
              <div className="mt-3 flex flex-col gap-2">
                {[
                  { name: "permissions.bookings", label: "Manage bookings" },
                  { name: "permissions.trips", label: "Manage trips" },
                  { name: "permissions.feedback", label: "View feedback" },
                ].map((item) => (
                  <label
                    key={item.name}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#d9e4df] px-3.5 py-3 text-sm text-slate-700 transition hover:bg-[#e6f0ed]"
                  >
                    <input
                      type="checkbox"
                      className="h-[18px] w-[18px] cursor-pointer accent-[#00483a]"
                      {...register(item.name)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* ================= RIGHT SIDE: details, access period, submit ================= */}
          <div className="flex min-w-0 flex-col gap-8">
            {/* Account details */}
            <section>
              <h2 className="text-base font-semibold">Account details</h2>
              <p className="mt-0.5 text-sm text-slate-500">How this admin signs in and can be reached.</p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Full name" error={errors.fullName}>
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    className={inputClass}
                    aria-invalid={Boolean(errors.fullName)}
                    {...register("fullName", { required: "Full name is required" })}
                  />
                </Field>

                <Field label="Email address" error={errors.email}>
                  <input
                    type="email"
                    placeholder="e.g. john@example.com"
                    className={inputClass}
                    aria-invalid={Boolean(errors.email)}
                    {...register("email", {
                      required: "Email is required",
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: "Enter a valid email address",
                      },
                    })}
                  />
                </Field>

                <Field label="Phone number" error={errors.phone}>
                  <input
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
                    className={inputClass}
                    aria-invalid={Boolean(errors.phone)}
                    {...register("phone", {
                      required: "Phone number is required",
                      pattern: {
                        value: /^[+\d\s()-]{7,20}$/,
                        message: "Enter a valid phone number",
                      },
                    })}
                  />
                </Field>

                <Field label="Password" error={errors.password}>
                  <input
                    type="password"
                    placeholder="At least 8 characters"
                    className={inputClass}
                    aria-invalid={Boolean(errors.password)}
                    {...register("password", {
                      required: "Password is required",
                      minLength: {
                        value: 8,
                        message: "Password must be at least 8 characters",
                      },
                    })}
                  />
                </Field>
              </div>
            </section>

            {/* Access period */}
            <section className="border-t border-[#e6f0ed] pt-6">
              <h2 className="text-base font-semibold">Access period</h2>
              <p className="mt-0.5 text-sm text-slate-500">The dates this admin account is active.</p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Start date" error={errors.startDate}>
                  <input
                    type="date"
                    min={today}
                    className={inputClass}
                    aria-invalid={Boolean(errors.startDate)}
                    {...register("startDate", { required: "Start date is required" })}
                  />
                </Field>
                <Field label="End date" error={errors.endDate}>
                  <input
                    type="date"
                    min={today}
                    className={inputClass}
                    aria-invalid={Boolean(errors.endDate)}
                    {...register("endDate", {
                      required: "End date is required",
                      validate: (value) =>
                        new Date(value) >= new Date(watch("startDate")) ||
                        "End date must be after start date",
                    })}
                  />
                </Field>
              </div>
            </section>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f97316] px-8 py-3.5 text-base font-bold text-white transition hover:bg-[#ea6a0c] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/30 disabled:cursor-wait disabled:opacity-75 sm:ml-auto sm:w-auto"
            >
              {isSubmitting && (
                <span
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/45 border-t-white"
                  aria-hidden="true"
                />
              )}
              {isSubmitting ? "Adding admin..." : "Add admin"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}