"use client";

import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { launchChecklist } from "@/lib/site/tools";

export function FormLaunchChecklist() {
  const [checked, setChecked] = useState<number[]>([]);
  const total = launchChecklist.length;
  const done = `${checked.length} of ${total} checks complete`;
  const percent = (checked.length * 100) / total;
  const summary = `d3CRM form launch checklist: ${checked.length}/${total} checked\n\n${launchChecklist.map((item, index) => `${checked.includes(index) ? "[x]" : "[ ]"} ${item.title}\n    ${item.detail}`).join("\n\n")}`;

  function toggle(index: number, on: boolean) {
    setChecked(on ? [...checked, index] : checked.filter((value) => value !== index));
  }

  return (
    <section className="site-checklist" aria-label="Interactive form launch checklist">
      <div className="site-progress">
        <p role="status">{done}</p>
        {/* The shared Progress keeps the value to itself, so it is said here for screen readers. */}
        <Progress
          className="track"
          value={percent}
          aria-label="Launch checklist progress"
          aria-valuetext={done}
        />
      </div>
      <ul>
        {launchChecklist.map((item, index) => (
          <li key={item.title}>
            <Label className="check">
              <Checkbox checked={checked.includes(index)} onCheckedChange={(on) => toggle(index, on === true)} />
              <span>
                <strong>{item.title}</strong>
                <span>{item.detail}</span>
              </span>
            </Label>
          </li>
        ))}
      </ul>
      <div className="actions">
        <CopyButton value={summary} label="Copy checklist" />
        <Button variant="outline" type="button" onClick={() => window.print()}>
          Print checklist
        </Button>
        <Button variant="ghost" type="button" onClick={() => setChecked([])} disabled={!checked.length}>
          Reset
        </Button>
      </div>
      <details>
        <summary>
          <h3>View checklist as text</h3>
        </summary>
        <pre className="code">{summary}</pre>
      </details>
      <p className="note">Your checkmarks stay on this page and reset when you reload. This checklist records your review; it does not inspect or certify your website.</p>
    </section>
  );
}
