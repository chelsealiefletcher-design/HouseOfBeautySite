import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SalonOnboarding() {
  const [currentStep, setCurrentStep] = useState(1);
  
  const steps = [
    { id: 1, title: "Welcome", description: "Get started with your salon setup" },
    { id: 2, title: "Basic Information", description: "Tell us about your salon" },
    { id: 3, title: "Services", description: "What services do you offer?" },
    { id: 4, title: "Team", description: "Add your staff members" },
    { id: 5, title: "Complete", description: "You're all set!" },
  ];

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-6">
      <Card className="w-full max-w-4xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-foreground">
            Welcome to BeautyHub!
          </CardTitle>
          <p className="text-muted-foreground">
            Let's get your salon set up and ready for customers
          </p>
        </CardHeader>
        
        <CardContent>
          {/* Progress Bar */}
          <div className="flex items-center justify-between mb-8">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                  step.id <= currentStep 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {step.id}
                </div>
                <div className="ml-2 hidden sm:block">
                  <p className={`text-sm font-medium ${
                    step.id <= currentStep ? 'text-foreground' : 'text-muted-foreground'
                  }`}>
                    {step.title}
                  </p>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                </div>
                {index < steps.length - 1 && (
                  <div className="flex-1 h-px bg-border mx-4 min-w-8"></div>
                )}
              </div>
            ))}
          </div>

          {/* Step Content */}
          <div className="min-h-96 flex items-center justify-center">
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-4">
                Step {currentStep}: {steps[currentStep - 1]?.title}
              </h3>
              <p className="text-muted-foreground mb-8">
                This onboarding process will help you configure your salon for success.
              </p>
              
              <div className="flex gap-4 justify-center">
                {currentStep > 1 && (
                  <Button 
                    variant="outline" 
                    onClick={() => setCurrentStep(currentStep - 1)}
                    data-testid="button-back"
                  >
                    Back
                  </Button>
                )}
                
                <Button 
                  onClick={() => {
                    if (currentStep < steps.length) {
                      setCurrentStep(currentStep + 1);
                    }
                  }}
                  data-testid="button-next"
                >
                  {currentStep === steps.length ? 'Get Started' : 'Next'}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
