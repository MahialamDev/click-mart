"use client";

import axiosInstance from "@/Hooks/axiosInstance";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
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
      <span className="label-text mb-1 font-medium">{labels[name]}</span>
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
          className="input input-bordered min-w-0 flex-1 bg-base-100 text-base-content"
        />
        {saved?.[name] && (
          <button
            type="button"
            className="btn btn-ghost btn-sm text-error"
            onClick={() => clearCredential(name)}
          >
            Remove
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
    <form
      onSubmit={save}
      className="space-y-7 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-8"
    >
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold">Steadfast</h2>
          <p className="text-sm text-base-content/60">
            Get these keys from your Steadfast merchant account.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("steadfastApiKey")}
          {field("steadfastSecretKey")}
        </div>
      </section>

      <div className="divider my-0" />

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold">Pathao</h2>
          <p className="text-sm text-base-content/60">
            Use Sandbox for testing. Switch to Live only after verifying your credentials.
          </p>
        </div>
        <label className="form-control max-w-sm">
          <span className="label-text mb-1 font-medium">Environment</span>
          <select
            value={environment}
            onChange={(event) => setEnvironment(event.target.value as Environment)}
            className="select select-bordered bg-base-100 text-base-content"
          >
            <option value="SANDBOX">Sandbox</option>
            <option value="LIVE">Live</option>
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("pathaoClientId")}
          {field("pathaoClientSecret")}
          {field("pathaoUsername")}
          {field("pathaoPassword")}
          {field("pathaoStoreId")}
        </div>
      </section>

      <div className="flex justify-end border-t border-base-300 pt-5">
        <button type="submit" className="btn btn-primary min-w-40" disabled={saving}>
          {saving ? <span className="loading loading-spinner loading-sm" /> : null}
          Save courier settings
        </button>
      </div>
    </form>
  );
}
