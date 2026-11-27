import { IsNotEmpty, IsString, IsOptional, IsArray, MinLength, MaxLength, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateArtistProfileDto {
  @ApiProperty({ example: 'dj-wavelive' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(40)
  @Matches(/^[a-z0-9-]+$/, { message: 'Slug can only contain lowercase letters, numbers, and dashes' })
  slug!: string;

  @ApiProperty({ example: 'DJ WaveLive' })
  @IsString()
  @IsNotEmpty()
  displayName!: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  bio?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  coverImage?: string;

  @ApiPropertyOptional({ type: [String], example: ['House', 'Techno'] })
  @IsArray()
  @IsOptional()
  genres?: string[];

  @ApiPropertyOptional({ example: { instagram: 'https://instagram.com/djwavelive' } })
  @IsOptional()
  socialLinks?: Record<string, string>;
}
