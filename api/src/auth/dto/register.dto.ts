import { IsEmail, IsString, MinLength, IsBoolean } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8, { message: 'Senha deve ter no mínimo 8 caracteres' })
  password: string;

  @IsString()
  @MinLength(2)
  name: string;

  @IsBoolean()
  lgpdConsent: boolean;
}
