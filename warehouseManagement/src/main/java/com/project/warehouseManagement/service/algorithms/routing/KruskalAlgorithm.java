package com.project.warehouseManagement.service.algorithms.routing;

import java.util.*;

public class KruskalAlgorithm {
    private static class Edge implements Comparable<Edge> {
        int source;
        int destination;
        double weight;

        public Edge(int source, int destination, double weight) {
            this.source = source;
            this.destination = destination;
            this.weight = weight;
        }

        @Override
        public int compareTo(Edge other) {
            return Double.compare(this.weight, other.weight);
        }
    }

    private static class DisjointSet {
        private int[] parent;
        private int[] rank;

        public DisjointSet(int size) {
            parent = new int[size];
            rank = new int[size];
            for (int i = 0; i < size; i++) {
                parent[i] = i;
                rank[i] = 0;
            }
        }

        public int find(int x) {
            if (parent[x] != x) {
                parent[x] = find(parent[x]);
            }
            return parent[x];
        }

        public void union(int x, int y) {
            int rootX = find(x);
            int rootY = find(y);

            if (rootX == rootY) return;

            if (rank[rootX] < rank[rootY]) {
                parent[rootX] = rootY;
            } else if (rank[rootX] > rank[rootY]) {
                parent[rootY] = rootX;
            } else {
                parent[rootY] = rootX;
                rank[rootX]++;
            }
        }
    }

    public static class DeliveryLocation {
        private int id;
        private double latitude;
        private double longitude;
        private String address;

        public DeliveryLocation(int id, double latitude, double longitude, String address) {
            this.id = id;
            this.latitude = latitude;
            this.longitude = longitude;
            this.address = address;
        }

        // Getters
        public int getId() { return id; }
        public double getLatitude() { return latitude; }
        public double getLongitude() { return longitude; }
        public String getAddress() { return address; }
    }

    public static class MSTResult {
        private List<Edge> mstEdges;
        private double totalDistance;

        public MSTResult(List<Edge> mstEdges, double totalDistance) {
            this.mstEdges = mstEdges;
            this.totalDistance = totalDistance;
        }

        public List<Edge> getMstEdges() { return mstEdges; }
        public double getTotalDistance() { return totalDistance; }
    }

    public static MSTResult findMST(List<DeliveryLocation> locations) {
        int n = locations.size();
        List<Edge> edges = new ArrayList<>();
        
        // Create edges between all pairs of locations
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                double distance = calculateDistance(
                    locations.get(i).getLatitude(), 
                    locations.get(i).getLongitude(),
                    locations.get(j).getLatitude(), 
                    locations.get(j).getLongitude()
                );
                edges.add(new Edge(i, j, distance));
            }
        }

        // Sort edges by weight
        Collections.sort(edges);

        // Initialize disjoint set
        DisjointSet ds = new DisjointSet(n);
        List<Edge> mstEdges = new ArrayList<>();
        double totalDistance = 0;

        // Process edges in order of increasing weight
        for (Edge edge : edges) {
            int rootSource = ds.find(edge.source);
            int rootDest = ds.find(edge.destination);

            if (rootSource != rootDest) {
                mstEdges.add(edge);
                totalDistance += edge.weight;
                ds.union(rootSource, rootDest);
            }
        }

        return new MSTResult(mstEdges, totalDistance);
    }

    private static double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Earth's radius in kilometers

        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        
        return R * c;
    }
} 