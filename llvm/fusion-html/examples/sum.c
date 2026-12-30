// Precondition: n >= 0, n readable elements, sum of positives <= INT_MAX.
int sumPositive(int a[], int n) {
    int sum = 0;
    for (int i = 0; i < n; ++i) {
        if (a[i] > 0)
            sum = sum + a[i];
    }
    return sum;
}
