/**
 * TypeScript declarations for Google Identity Services API
 * https://developers.google.com/identity/gsi/web/reference/js-reference
 */

interface IdConfiguration {
  client_id: string;
  auto_select?: boolean;
  callback: (response: CredentialResponse) => void;
  context?: string;
  nonce?: string;
  cancel_on_tap_outside?: boolean;
  itp_support?: boolean;
  log_level?: 'debug' | 'info' | 'warn' | 'error';
  ux_mode?: 'popup' | 'redirect';
  login_uri?: string;
  state_cookie_domain?: string;
  hosted_domain?: string;
  select_by?: string;
  use_fedcm_for_prompt?: boolean;
}

interface CredentialResponse {
  credential: string;
  select_by: string;
  clientId?: string;
}

interface GsiButtonConfiguration {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  width?: string;
  local?: string;
  click_listener?: () => void;
}

interface PromptMomentNotification {
  getMomentType(): string;
  getDismissedReason(): string;
  getNotDisplayedReason(): string;
  isDisplayed(): boolean;
  isNotDisplayed(): boolean;
  isSkippedMoment(): boolean;
  getSkippedReason(): string;
  isDismissedMoment(): boolean;
}

interface GoogleAccountsId {
  initialize(config: IdConfiguration): void;
  prompt(momentListener?: (notification: PromptMomentNotification) => void): void;
  renderButton(parent: HTMLElement, options: GsiButtonConfiguration): void;
  disableAutoSelect(): void;
  revoke(userId: string, done: (done: { successful: boolean; error?: string }) => void): void;
  cancel(): void;
}

interface GoogleAccounts {
  id: GoogleAccountsId;
  oauth2: {
    initTokenClient(config: {
      client_id: string;
      scope?: string;
      callback: (response: { access_token: string }) => void;
      error_callback?: (error: { type: string; message: string }) => void;
    }): {
      requestAccessToken(): void;
    };
  };
}

interface Window {
  google?: {
    accounts: GoogleAccounts;
  };
}
