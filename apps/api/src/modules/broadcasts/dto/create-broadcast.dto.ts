import { IsNotEmpty, IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBroadcastDto {
  @ApiProperty({ example: 'Sunset Sessions: Melodic House & Techno' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string;

  @ApiPropertyOptional({ example: 'Live 2-hour set with new unreleased tracks.' })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ example: 'House' })
  @IsString()
  @IsOptional()
  genre?: string;

  @ApiPropertyOptional({ example: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800' })
  @IsString()
  @IsOptional()
  coverImage?: string;
}
