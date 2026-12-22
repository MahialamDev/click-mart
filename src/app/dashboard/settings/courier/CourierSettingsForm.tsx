"use client";

import axiosInstance from "@/Hooks/axiosInstance";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { KeyRound, Save, ShieldCheck, Trash2, Truck } from "lucide-react";
import { toast } from "react-hot-toast";

type SecretField =
  | "steadfastApiKey"
  | "steadfastSecretKey"
  | "pathaoClientId"
  | "pathaoClientSecret"
  | "pathaoUsername"
  | "pathaoPassword"
  | "pathaoStoreId";
type Environment = "SANDBOX" | "LIVE";
type Values = Record<SecretField, string>;
type SavedValues = Record<SecretField, string | null> & {
  pathaoEnvironment: Environment;
};

const emptyValues: Values = {
  steadfastApiKey: "",
  steadfastSecretKey: "",
  pathaoClientId: "",
  pathaoClientSecret: "",
  pathaoUsername: "",
  pathaoPassword: "",
  pathaoStoreId: "",
};

const labels: Record<SecretField, string> = {
  steadfastApiKey: "Steadfast API Key",
  steadfastSecretKey: "Steadfast Secret Key",
  pathaoClientId: "Pathao Client ID",
  pathaoClientSecret: "Pathao Client Secret",
  pathaoUsername: "Pathao Username",
  pathaoPassword: "Pathao Password",
  pathaoStoreId: "Pathao Store ID",
};

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

export default function CourierSettingsForm() {
  const [values, setValues] = useState<Values>(emptyValues);
  const [saved, setSaved] = useState<SavedValues | null>(null);
  const [clearSecrets, setClearSecrets] = useState<SecretField[]>([]);
  const [environment, setEnvironment] = useState<Environment>("SANDBOX");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const loadSettings = async () => {
      try {
        const response = await axiosInstance.get<ApiResponse<SavedValues>>(
          "/settings/courier",
        );
        if (!response.data.success || !response.data.data) {
          throw new Error(response.data.message || "Courier settings could not be loaded.");
        }
        if (active) {
          setSaved(response.data.data);
          setEnvironment(response.data.data.pathaoEnvironment);
        }
      } catch {
        if (active) toast.error("Courier settings could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadSettings();
    return () => {
      active = false;
    };
  }, []);

  const updateCredential = (field: SecretField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (value) {
      setClearSecrets((current) => current.filter((entry) => entry !== field));
    }
  };

  const clearCredential = (field: SecretField) => {
    setValues((current) => ({ ...current, [field]: "" }));
    setClearSecrets((current) =>
      current.includes(field) ? current : [...current, field],
    );
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const response = await axiosInstance.put<ApiResponse<SavedValues>>(
        "/settings/courier",
        { ...values, pathaoEnvironment: environment, clearSecrets },
      );
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || "Courier settings could not be saved.");
      }
      setSaved(response.data.data);
      setEnvironment(response.data.data.pathaoEnvironment);
      setValues(emptyValues);
      setClearSecrets([]);
      toast.success("Courier settings saved.");
    } catch {
      toast.error("Courier settings could not be saved. Check the encryption key and values.");
    } finally {
      setSaving(false);
    }
  };

  const field = (name: SecretField) => (
    <label key={name} className="form-control">
      <span className="label-text mb-1.5 font-semibold text-base-content/80">
        {labels[name]}
      </span>
      <div className="flex gap-2">
        <input
          type="password"
          autoComplete="new-password"
          value={values[name]}
          onChange={(event) => updateCredential(name, event.target.value)}
          placeholder={
            saved?.[name]
              ? `Saved as ${saved[name]} — enter a replacement`
              : "Enter credential"
          }
          className="input input-bordered min-w-0 flex-1 bg-base-100 text-base-content focus:outline-primary"
        />
        {saved?.[name] && (
          <button
            type="button"
            className="btn btn-ghost btn-square btn-sm text-error hover:bg-error/10"
            onClick={() => clearCredential(name)}
            aria-label={`Remove ${labels[name]}`}
            title={`Remove ${labels[name]}`}
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </label>
  );

  if (loading) {
    return (
      <div role="status" className="flex min-h-48 items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <section className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
        <header className="flex flex-col gap-3 border-b border-base-300 bg-base-200/40 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <KeyRound size={21} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-base-content">Steadfast</h2>
              <p className="mt-0.5 text-sm text-base-content/60">
                Connect your Steadfast merchant account.
              </p>
            </div>
          </div>
          <span className="badge badge-outline badge-primary self-start sm:self-auto">
            API credentials
          </span>
        </header>
        <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
          {field("steadfastApiKey")}
          {field("steadfastSecretKey")}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
        <header className="flex flex-col gap-3 border-b border-base-300 bg-base-200/40 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
              <Truck size={22} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-base-content">Pathao</h2>
              <p className="mt-0.5 text-sm text-base-content/60">
                Configure your Pathao merchant integration.
              </p>
            </div>
          </div>
          <span
            className={`badge self-start sm:self-auto ${
              environment === "LIVE" ? "badge-warning" : "badge-info badge-outline"
            }`}
          >
            {environment === "LIVE" ? "Live environment" : "Sandbox environment"}
          </span>
        </header>

        <div className="p-5 sm:p-6">
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-info/20 bg-info/5 p-4">
            <ShieldCheck className="mt-0.5 shrink-0 text-info" size={19} />
            <div>
              <p className="text-sm font-semibold text-base-content">
                Keep your credentials secure
              </p>
              <p className="mt-1 text-xs leading-relaxed text-base-content/60">
                Use Sandbox while testing. Switch to Live only after verifying your credentials.
              </p>
            </div>
          </div>

          <label className="form-control mb-5 max-w-sm">
            <span className="label-text mb-1.5 font-semibold text-base-content/80">
              Environment
            </span>
            <select
              value={environment}
              onChange={(event) => setEnvironment(event.target.value as Environment)}
              className="select select-bordered w-full bg-base-100 text-base-content focus:outline-primary"
            >
              <option value="SANDBOX">Sandbox</option>
              <option value="LIVE">Live</option>
            </select>
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            {field("pathaoClientId")}
            {field("pathaoClientSecret")}
            {field("pathaoUsername")}
            {field("pathaoPassword")}
            {field("pathaoStoreId")}
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="text-xs text-base-content/60">
          Courier settings are used when dispatching orders.
        </p>
        <button
          type="submit"
          className="btn btn-primary min-w-44"
          disabled={saving}
        >
          {saving ? (
            <span className="loading loading-spinner loading-sm" />
          ) : (
            <Save size={16} />
          )}
          Save courier settings
        </button>
      </div>
    </form>
  );
}
