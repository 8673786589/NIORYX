
export type EvidenceType =
  | "TRANSACTION_RECORD"
  | "DOCUMENT"
  | "IMAGE"
  | "VIDEO"
  | "OTHER";

export interface Evidence {
  evidence_id: string;
  investigation_id: string;
  title: string;
  description: string;
  evidence_type: EvidenceType;
  file_name: string;
  file_size: number;
  content_type: string;
  uploaded_by: string;
  uploaded_at: string;
  checksum: string | null;
}

export interface EvidenceUpload {
  investigation_id: string;
  title: string;
  description: string;
  evidence_type: EvidenceType;
  file: File;
}
