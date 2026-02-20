import { IsString, Length, Matches, IsOptional } from 'class-validator';

export class MfaCodeDto {
  @IsOptional()
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/, { message: 'Código deve ter 6 dígitos' })
  code?: string;
}
