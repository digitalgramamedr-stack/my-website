// Dual-Mode UTIITSL Adapter Architecture
// MODE 1 (Active): Authorized Distributor / PSA Workflow (zero scraping, zero stored portal passwords)
// MODE 2 (Future-Ready): Direct API Integration — HARD-DISABLED until written authorization & official docs exist.

export interface PanSubmissionResult {
  mode: "psa_distributor" | "direct_api";
  submitted: boolean;
  portalUrl?: string;
  message: string;
}

export interface IPanSubmissionAdapter {
  mode: "psa_distributor" | "direct_api";
  isEnabled(): boolean;
  prepareSubmission(params: {
    panAppNo: string;
    formCode: string;
  }): Promise<PanSubmissionResult>;
}

export class PsaDistributorAdapter implements IPanSubmissionAdapter {
  mode: "psa_distributor" = "psa_distributor";

  isEnabled(): boolean {
    return true;
  }

  async prepareSubmission(params: {
    panAppNo: string;
    formCode: string;
  }): Promise<PanSubmissionResult> {
    const officialPortalUrl =
      process.env.UTIITSL_PSA_PORTAL_URL || "https://www.pan.utiitsl.com/";
    return {
      mode: "psa_distributor",
      submitted: false, // Never claims Submitted until operator records official UTIITSL ack no!
      portalUrl: officialPortalUrl,
      message: `Application ${params.panAppNo} (${params.formCode}) is ready for submission on the authorized UTIITSL PSA portal. Record the official UTIITSL Acknowledgement Number after submission.`,
    };
  }
}

export class DirectUtiitslApiAdapter implements IPanSubmissionAdapter {
  mode: "direct_api" = "direct_api";

  isEnabled(): boolean {
    return (
      process.env.PAN_DIRECT_API_ENABLED === "true" &&
      Boolean(process.env.UTIITSL_API_BASE_URL) &&
      Boolean(process.env.UTIITSL_API_CLIENT_ID)
    );
  }

  async prepareSubmission(): Promise<PanSubmissionResult> {
    if (!this.isEnabled()) {
      throw new Error(
        "UTIITSL Direct API mode is disabled. Written UTIITSL authorization, official API documentation, and approved credentials are required before enabling Mode 2."
      );
    }
    throw new Error(
      "Direct API endpoint integration awaits official UTIITSL API specification."
    );
  }
}

export function getActivePanAdapter(): IPanSubmissionAdapter {
  const direct = new DirectUtiitslApiAdapter();
  if (direct.isEnabled()) {
    return direct;
  }
  return new PsaDistributorAdapter();
}
