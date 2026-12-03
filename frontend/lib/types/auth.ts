export interface LoginBody {
    email: string;
    senha: string;
}

export interface LoginResponse {
    access_token: string;
    refresh_token: string;
    token_type: string;
}