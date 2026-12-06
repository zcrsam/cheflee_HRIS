import React from "react";
import ModulePage from "./ModulePage.jsx";
import { F, BR, DOCSTAT } from "./Common.jsx";

/* Employee Management → Other Employment Documents (requirements / documents tracking per employee). */
export const DOCUMENT_FIELDS = [
  F("title", "Employee"),
  F("ref", "Requirement"),
  F("owner", "Handled By"),
  F("branch", "Branch", "select", BR),
  F("due", "Expiry / Due", "date"),
  F("status", "Status", "select", DOCSTAT),
  F("notes", "Notes", "textarea"),
];

export default function OtherEmploymentDocuments(props) {
  return <ModulePage {...props} sub="other-employment-documents" fields={DOCUMENT_FIELDS} />;
}