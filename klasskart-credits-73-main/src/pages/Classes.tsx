import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { API } from "@/lib/api";
import ClassCard from "@/components/ClassCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Filter } from "lucide-react";


const Classes = () => {

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedFrom, setLoadedFrom] = useState<'backend'|'local'|'unknown'>('unknown');
  const [credits, setCredits] = useState<number | null>(null);
  const navigate = useNavigate();
  // Get user credits from localStorage
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (user && typeof user.credits === "number") {
      setCredits(user.credits);
    }
  }, []);

  const categories = ["All", "Fitness", "Cooking", "Art", "Wellness", "Dance", "Music", "Photography", "Language"];

  useEffect(() => {
    setLoading(true);
    // Try backend first, fallback to local data in src/data/classesData.ts
    fetch(`${API}/api/classes`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setClasses(data);
          setLoadedFrom('backend');
        } else {
          // dynamic import local data as fallback
          import("../data/classesData").then(mod => { setClasses(mod.classesData); setLoadedFrom('local'); });
        }
        setLoading(false);
      })
      .catch(() => {
        import("../data/classesData").then(mod => { setClasses(mod.classesData); setLoadedFrom('local'); }).finally(() => setLoading(false));
      });
    // listen for class list changes from other tabs/pages and refetch
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'classes:lastUpdated') {
        setLoading(true);
        fetch(`${API}/api/classes`).then(res => res.json()).then(data => { if (Array.isArray(data)) { setClasses(data); setLoadedFrom('backend'); } }).finally(() => setLoading(false));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const filteredClasses = classes.filter(cls => {
    const matchesSearch = cls.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (cls.instructor?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    const matchesCategory = selectedCategory === "All" || cls.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-accent/5">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        {/* Show available credits */}
        {credits !== null && (
          <div className="flex justify-end mb-4">
            <div className="bg-primary text-primary-foreground rounded-lg px-4 py-2 shadow font-semibold">
              Available Credits: <span className="font-bold">{credits}</span>
            </div>
          </div>
        )}
        {/* Category Hero Image */}
        <div className="mb-8 flex justify-center">
          {selectedCategory !== "All" && (
            <img
              src={`/${selectedCategory.toLowerCase()}-class.jpg`}
              alt={selectedCategory + " class"}
              className="rounded-xl shadow-lg max-h-64 object-cover"
              onError={e => (e.currentTarget.style.display = 'none')}
            />
          )}
        </div>
        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-primary to-primary-light bg-clip-text text-transparent">
            Discover Amazing Classes
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From fitness to cooking, art to wellness - find your perfect class and book with credits
          </p>
        </div>

        {/* Search and Filter Section */}
        <div className="mb-8 space-y-4">
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              type="text"
              placeholder="Search classes or instructors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 transition-smooth focus:ring-primary"
            />
          </div>
          
          <div className="flex flex-wrap justify-center gap-2">
            {categories.map((category) => (
              <Badge
                key={category}
                variant={selectedCategory === category ? "default" : "secondary"}
                className={`cursor-pointer transition-smooth ${
                  selectedCategory === category 
                    ? "gradient-primary text-primary-foreground" 
                    : "hover:bg-primary/20"
                }`}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </Badge>
            ))}
          </div>
        </div>

        {/* Classes Grid */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">Loading classes...</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredClasses.map((cls) => (
                <div key={cls.id} onClick={() => navigate(`/class/${cls.id}`)} className="cursor-pointer">
                  <ClassCard
                    {...cls}
                    instructor={cls.instructor?.name || ""}
                    image={cls.image && !cls.image.startsWith("http") && !cls.image.startsWith("/") ? `/src/assets/${cls.image}` : (cls.image || "")}
                  />
                </div>
              ))}
            </div>
            {filteredClasses.length === 0 && (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg">No classes found matching your criteria.</p>
                <Button
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedCategory("All");
                  }}
                  className="mt-4 gradient-primary text-primary-foreground border-0"
                >
                  Clear Filters
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Classes;