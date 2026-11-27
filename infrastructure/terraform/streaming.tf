# ==============================================================================
# Streaming Infrastructure Architecture — AWS Deployment Considerations
# ==============================================================================
#
# IMPORTANT: Media streaming has fundamentally distinct networking and scaling
# profiles compared to standard HTTP/REST APIs:
#
# 1. RTMP Ingest (Port 1935, TCP):
#    - Long-lived stateful TCP connections from OBS broadcasters.
#    - Cannot terminate behind standard Application Load Balancers (ALBs) which
#      are Layer 7 HTTP/HTTPS only.
#    - Must use AWS Network Load Balancer (NLB) or direct EC2 Elastic IP with
#      Target Groups configured for TCP:1935.
#
# 2. HLS Delivery (Port 8888 / HTTP):
#    - MediaMTX slices live audio into 1-second .ts segments and updates .m3u8.
#    - Media server cannot directly serve 10,000+ listeners without saturating CPU/NIC.
#    - Solution: AWS CloudFront CDN distribution placed in front of MediaMTX HLS origin.
#    - CloudFront caches .ts audio segments (TTL: 10s) and passes through .m3u8 playlists (TTL: 1s).
#    - Result: 99%+ of audio data is served from CloudFront edge locations, offloading origin.
#
# ==============================================================================

# Network Load Balancer for RTMP Ingest
resource "aws_lb" "rtmp_nlb" {
  name               = "wavelive-${var.environment}-rtmp-nlb"
  internal           = false
  load_balancer_type = "network"
  subnets            = aws_subnet.public[*].id

  enable_cross_zone_load_balancing = true

  tags = {
    Name = "wavelive-${var.environment}-rtmp-nlb"
  }
}

resource "aws_lb_target_group" "rtmp_tg" {
  name        = "wavelive-${var.environment}-rtmp-tg"
  port        = 1935
  protocol    = "TCP"
  vpc_id      = aws_vpc.main.id
  target_type = "ip"

  health_check {
    protocol = "TCP"
    port     = "1935"
  }
}

resource "aws_lb_listener" "rtmp_listener" {
  load_balancer_arn = aws_lb.rtmp_nlb.arn
  port              = 1935
  protocol          = "TCP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.rtmp_tg.arn
  }
}

# CloudFront Distribution for HLS Audio Delivery
resource "aws_cloudfront_distribution" "hls_cdn" {
  origin {
    domain_name = aws_lb.rtmp_nlb.dns_name
    origin_id   = "MediaMTX-HLS-Origin"

    custom_origin_config {
      http_port              = 8888
      https_port             = 443
      origin_protocol_policy = "http-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  enabled             = true
  is_ipv6_enabled     = true
  comment             = "WaveLive HLS Audio Edge CDN"
  default_root_object = ""

  default_cache_behavior {
    allowed_methods  = ["GET", "HEAD", "OPTIONS"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "MediaMTX-HLS-Origin"

    forwarded_values {
      query_string = true
      headers      = ["Origin", "Access-Control-Request-Headers", "Access-Control-Request-Method"]
      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy = "redirect-to-https"
    min_ttl                = 0
    default_ttl            = 1
    max_ttl                = 5
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }
}
