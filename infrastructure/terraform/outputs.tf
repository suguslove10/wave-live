output "vpc_id" {
  value = aws_vpc.main.id
}

output "rtmp_ingest_endpoint" {
  description = "RTMP ingest endpoint for OBS broadcasting"
  value       = "rtmp://${aws_lb.rtmp_nlb.dns_name}:1935"
}

output "hls_cdn_domain" {
  description = "CloudFront domain for listener audio playback"
  value       = aws_cloudfront_distribution.hls_cdn.domain_name
}
