"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { campaignFields, campaignUrl, type CampaignInput } from "@/lib/site/tools";

const labels = { utm_source: "Source", utm_medium: "Medium", utm_campaign: "Campaign name", utm_term: "Term (optional)", utm_content: "Content (optional)" };
const examples = { utm_source: "newsletter", utm_medium: "email", utm_campaign: "autumn-launch", utm_term: "", utm_content: "header-link" };
const optional: readonly string[] = ["utm_term", "utm_content"];

export function CampaignUrlBuilder() {
  const [url, setUrl] = useState("");
  const [campaign, setCampaign] = useState<CampaignInput>({ utm_source: "", utm_medium: "", utm_campaign: "", utm_term: "", utm_content: "" });
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  // A finished link must never be shown beside values it was not built from.
  function clearResult() {
    setResult("");
    setError("");
  }

  function build(event: React.FormEvent) {
    event.preventDefault();
    try {
      setResult(campaignUrl(url, campaign));
      setError("");
    } catch (problem) {
      setResult("");
      setError(problem instanceof Error ? problem.message : "Check the values and try again.");
    }
  }

  return (
    <form className="form site-builder" onSubmit={build}>
      <Label className="field">
        <span>Website URL</span>
        <Input
          type="url"
          required
          maxLength={2048}
          placeholder="https://example.com/contact"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            clearResult();
          }}
        />
      </Label>
      <div className="fields">
        {campaignFields.map((key) => (
          <Label className="field" key={key}>
            <span>{labels[key]}</span>
            <Input
              required={!optional.includes(key)}
              maxLength={200}
              value={campaign[key]}
              placeholder={examples[key]}
              onChange={(event) => {
                setCampaign({ ...campaign, [key]: event.target.value });
                clearResult();
              }}
            />
          </Label>
        ))}
      </div>
      <p className="note">Source and medium are lowercased. Existing UTM values are replaced; other query parameters and fragments are preserved. Keep personal information out of campaign values.</p>
      <div className="actions">
        <Button variant="outline" type="submit">
          Build campaign URL
        </Button>
      </div>
      {error && <Alert variant="destructive">{error}</Alert>}
      {result && (
        <div className="site-result-link">
          <Label className="field">
            <span>Campaign URL</span>
            <Textarea rows={4} readOnly value={result} />
          </Label>
          <div className="actions">
            <CopyButton value={result} label="Copy campaign URL" />
          </div>
          <p className="note" role="status">
            Your campaign URL is ready.
          </p>
        </div>
      )}
    </form>
  );
}
