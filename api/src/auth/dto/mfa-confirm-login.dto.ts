import { IsString, IsUUID, Length, Matches } from 'class-validator';

export class MfaConfirmLoginDto {
  @IsUUID()
  mfaPendingToken: string;

  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/, { message: 'Código deve ter 6 dígitos' })
  code: string;
}
