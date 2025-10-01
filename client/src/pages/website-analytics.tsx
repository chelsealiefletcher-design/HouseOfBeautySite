import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, TrendingUp, ExternalLink } from "lucide-react";

export default function WebsiteAnalytics() {
  return (
    <AppShell>
      <div className="p-6 space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground" data-testid="text-analytics-title">
              Website Analytics
            </h1>
            <p className="text-muted-foreground mt-1">Connect analytics to monitor website performance</p>
          </div>
        </div>

        {/* Analytics Integration Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card data-testid="card-google-analytics">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <BarChart3 className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Google Analytics</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Track visitor behavior and traffic sources
                    </p>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Connect your Google Analytics account to track detailed website metrics including:
                </p>
                <ul className="text-sm text-muted-foreground space-y-2 ml-4 list-disc">
                  <li>Visitor traffic and page views</li>
                  <li>User demographics and behavior</li>
                  <li>Traffic sources and referrals</li>
                  <li>Conversion tracking</li>
                </ul>
                <Button variant="outline" className="w-full" asChild data-testid="button-setup-google-analytics">
                  <a href="https://analytics.google.com" target="_blank" rel="noopener noreferrer">
                    Set Up Google Analytics
                    <ExternalLink className="h-4 w-4 ml-2" />
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-conversion-tracking">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <TrendingUp className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Booking Analytics</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Monitor booking conversions
                    </p>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  View booking-related metrics from your salon dashboard:
                </p>
                <ul className="text-sm text-muted-foreground space-y-2 ml-4 list-disc">
                  <li>Total bookings and revenue</li>
                  <li>Popular services</li>
                  <li>Peak booking times</li>
                  <li>Customer retention</li>
                </ul>
                <Button variant="outline" className="w-full" asChild data-testid="button-view-booking-analytics">
                  <a href="/admin/dashboard">
                    View Booking Dashboard
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Setup Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Analytics Setup Guide</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <h4 className="text-base font-semibold mb-3">How to Connect Google Analytics</h4>
              <ol className="text-sm text-muted-foreground space-y-2 ml-4">
                <li>Create a Google Analytics account at <a href="https://analytics.google.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">analytics.google.com</a></li>
                <li>Set up a new property for your website</li>
                <li>Copy your Measurement ID (starts with "G-")</li>
                <li>Add the Measurement ID to your website settings</li>
                <li>Verify tracking is working using the Google Analytics real-time reports</li>
              </ol>
              
              <h4 className="text-base font-semibold mt-6 mb-3">Privacy & Compliance</h4>
              <p className="text-sm text-muted-foreground">
                Remember to update your privacy policy to disclose the use of analytics tracking.
                Ensure compliance with GDPR, CCPA, and other privacy regulations by implementing
                proper cookie consent mechanisms.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
