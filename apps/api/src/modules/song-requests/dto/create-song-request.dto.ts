import { IsNotEmpty, IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSongRequestDto {
  @ApiProperty({ example: 'Strobe' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  songTitle!: string;

  @ApiProperty({ example: 'deadmau5' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  songArtist!: string;

  @ApiPropertyOptional({ example: 'https://open.spotify.com/track/...' })
  @IsString()
  @IsOptional()
  link?: string;
}
